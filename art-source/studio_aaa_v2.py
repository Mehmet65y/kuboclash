import bpy
import bmesh
import math
import os
from mathutils import Vector

REPO = r"C:\Users\Furka\.gemini\antigravity\scratch\kuboclash-repo"
ART_DIR = os.path.join(REPO, "art-source")
OUT_DIR = os.path.join(REPO, "public", "assets", "3d")
os.makedirs(ART_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)


def inp(node, ident):
    """Find a node input socket by identifier or English name (safe under Turkish UI)."""
    for s in node.inputs:
        if getattr(s, "identifier", "") == ident or s.name == ident:
            return s
    return None


def out(node, ident):
    """Find a node output socket by identifier or English name (safe under Turkish UI)."""
    for s in node.outputs:
        if getattr(s, "identifier", "") == ident or s.name == ident:
            return s
    return None


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)
    for mat in list(bpy.data.materials):
        if mat.users == 0:
            bpy.data.materials.remove(mat)


def add_bevel(obj, width=0.04, segments=4):
    m = obj.modifiers.new(name="BevelMod", type="BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "NONE"
    return m


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def attach_col(objs, col):
    for obj in objs:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)


def setup_aaa_studio():
    """Unified KuboClash AAA studio world, softbox environment, and 135-degree lighting."""
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90

    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = -0.18

    # Procedural Studio Softbox World (deep royal navy floor -> warm-white softbox band -> cool sky zenith)
    if not scene.world:
        scene.world = bpy.data.worlds.new("KuboAAAStudioWorld")
    world = scene.world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep_xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    bg = nt.nodes.new("ShaderNodeBackground")
    w_out = nt.nodes.new("ShaderNodeOutputWorld")

    # Configure ColorRamp stops
    cr = ramp.color_ramp
    cr.interpolation = "LINEAR"
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.05, 0.10, 0.24, 1.0)
    cr.elements[1].position = 0.56
    cr.elements[1].color = (1.0, 0.96, 0.88, 1.0)
    e_mid = cr.elements.new(0.42)
    e_mid.color = (0.18, 0.30, 0.58, 1.0)
    e_top_band = cr.elements.new(0.68)
    e_top_band.color = (1.0, 0.96, 0.88, 1.0)
    e_zenith = cr.elements.new(0.86)
    e_zenith.color = (0.35, 0.62, 1.0, 1.0)

    inp(bg, "Strength").default_value = 1.15

    nt.links.new(out(tex_coord, "Generated"), sep_xyz.inputs[0])
    nt.links.new(out(sep_xyz, "Z"), ramp.inputs[0])
    nt.links.new(out(ramp, "Color"), bg.inputs[0])
    nt.links.new(out(bg, "Background"), w_out.inputs[0])

    # Default Camera (configured per asset before rendering)
    bpy.ops.object.camera_add(location=(0.0, -4.2, 1.25))
    cam = bpy.context.active_object
    cam.name = "StudioCamera"
    scene.camera = cam

    def add_area(name, loc, target, energy, size, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return l

    center = (0.0, 0.0, 0.30)
    # 135-degree top-left key light + cool-sapphire fill + bright rim backlight
    add_area("KeyLight_135", (-2.6, -2.8, 3.6), center, 240, 2.4, (1.0, 0.97, 0.90))
    add_area("FillLight_Sapphire", (2.8, -2.5, 1.3), center, 110, 3.2, (0.50, 0.78, 1.0))
    add_area("RimLight_Back", (0.5, 3.0, 2.7), center, 210, 2.2, (1.0, 0.94, 0.78))


def make_ceramic_pbr(name, rgb, roughness=0.22, metallic=0.05, coat=0.65, em_strength=0.04):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)

    inp(bsdf, "Base Color").default_value = (*rgb, 1.0)
    inp(bsdf, "Metallic").default_value = metallic
    inp(bsdf, "Roughness").default_value = roughness
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = coat
    if inp(bsdf, "Coat Roughness"):
        inp(bsdf, "Coat Roughness").default_value = 0.08
    if inp(bsdf, "Emission Color"):
        inp(bsdf, "Emission Color").default_value = (*rgb, 1.0)
        inp(bsdf, "Emission Strength").default_value = em_strength

    # Subtle tactile micro-grain bump via procedural Noise -> Bump
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    bump = nt.nodes.new("ShaderNodeBump")
    inp(noise, "Scale").default_value = 28.0
    inp(noise, "Detail").default_value = 4.0
    inp(bump, "Strength").default_value = 0.035
    inp(bump, "Distance").default_value = 0.02

    nt.links.new(out(tex_coord, "Object"), noise.inputs[0])
    nt.links.new(out(noise, "Fac"), inp(bump, "Height"))
    nt.links.new(out(bump, "Normal"), inp(bsdf, "Normal"))
    return mat


def make_gold_pbr(name="AAARoyalGold"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    inp(bsdf, "Base Color").default_value = (1.0, 0.74, 0.10, 1.0)
    inp(bsdf, "Metallic").default_value = 0.80
    inp(bsdf, "Roughness").default_value = 0.17
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = 0.55
    if inp(bsdf, "Coat Roughness"):
        inp(bsdf, "Coat Roughness").default_value = 0.06
    if inp(bsdf, "Emission Color"):
        inp(bsdf, "Emission Color").default_value = (1.0, 0.68, 0.08, 1.0)
        inp(bsdf, "Emission Strength").default_value = 0.08
    return mat


def make_silver_gold_pbr(name="AAASilverGold"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    inp(bsdf, "Base Color").default_value = (0.94, 0.89, 0.76, 1.0)
    inp(bsdf, "Metallic").default_value = 0.84
    inp(bsdf, "Roughness").default_value = 0.15
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = 0.55
    if inp(bsdf, "Emission Color"):
        inp(bsdf, "Emission Color").default_value = (0.85, 0.82, 0.70, 1.0)
        inp(bsdf, "Emission Strength").default_value = 0.05
    return mat


def make_crystal_pbr(name, rgb, em_strength=0.35):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    inp(bsdf, "Base Color").default_value = (*rgb, 1.0)
    inp(bsdf, "Metallic").default_value = 0.20
    inp(bsdf, "Roughness").default_value = 0.06
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = 1.0
    if inp(bsdf, "Coat Roughness"):
        inp(bsdf, "Coat Roughness").default_value = 0.03
    if inp(bsdf, "Emission Color"):
        inp(bsdf, "Emission Color").default_value = (*rgb, 1.0)
        inp(bsdf, "Emission Strength").default_value = em_strength
    return mat


def build_pilot_block_sky(col):
    """1. Pilot_BlockSky: Tactile 3D Sky Ceramic Puzzle Tile (#38bdf8) with colorblind dot."""
    rim_navy = make_ceramic_pbr("BlockRimNavy", (0.04, 0.09, 0.24), roughness=0.28, metallic=0.12, coat=0.5, em_strength=0.02)
    sky_body = make_ceramic_pbr("BlockSkyMain", (0.22, 0.74, 0.97), roughness=0.20, metallic=0.04, coat=0.72, em_strength=0.06)
    sky_plateau = make_ceramic_pbr("BlockSkyPlateau", (0.36, 0.82, 0.99), roughness=0.18, metallic=0.04, coat=0.78, em_strength=0.08)
    dot_white = make_ceramic_pbr("BlockEmblemDot", (0.90, 0.97, 1.0), roughness=0.14, metallic=0.04, coat=0.90, em_strength=0.18)

    objs = []
    # Dark-sapphire beveled outer rim base (facing -Y toward orthographic camera)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.14, 0.0))
    rim = bpy.context.active_object
    rim.scale = (1.02, 0.22, 1.02)
    rim.data.materials.append(rim_navy)
    add_bevel(rim, 0.075, 4)
    smooth(rim)
    objs.append(rim)

    # Main saturated Sky ceramic tile body with smooth multi-segment bevel
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    body = bpy.context.active_object
    body.scale = (0.94, 0.30, 0.94)
    body.data.materials.append(sky_body)
    add_bevel(body, 0.085, 5)
    smooth(body)
    objs.append(body)

    # Slightly recessed inner top plateau on front (-Y) face
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.155, 0.0))
    plateau = bpy.context.active_object
    plateau.scale = (0.64, 0.06, 0.64)
    plateau.data.materials.append(sky_plateau)
    add_bevel(plateau, 0.055, 4)
    smooth(plateau)
    objs.append(plateau)

    # Raised glossy circular dot micro-emblem (colorblind signifier)
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.165, depth=0.07, location=(0.0, -0.195, 0.0))
    dot = bpy.context.active_object
    dot.rotation_euler = (math.radians(90), 0.0, 0.0)
    dot.data.materials.append(dot_white)
    add_bevel(dot, 0.025, 3)
    smooth(dot)
    objs.append(dot)

    attach_col(objs, col)


def build_pilot_chest(col):
    """2. Pilot_Chest: Multi-part AAA Royal Sapphire Chest with ajar lid, coins & rivets."""
    sapphire = make_ceramic_pbr("ChestRoyalSapphire", (0.10, 0.27, 0.66), roughness=0.22, metallic=0.08, coat=0.68, em_strength=0.04)
    navy_trim = make_ceramic_pbr("ChestInnerNavy", (0.05, 0.11, 0.28), roughness=0.35, metallic=0.10, coat=0.3, em_strength=0.02)
    gold = make_gold_pbr("ChestRoyalGold")
    coin_gold = make_gold_pbr("ChestCoinGold")
    inner_glow = make_crystal_pbr("ChestInnerGlow", (1.0, 0.80, 0.18), em_strength=2.2)
    cyan_gem = make_crystal_pbr("ChestLockDiamond", (0.20, 0.88, 1.0), em_strength=0.45)

    objs = []

    # Chest base body
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.04))
    base = bpy.context.active_object
    base.scale = (1.36, 0.92, 0.64)
    base.data.materials.append(sapphire)
    add_bevel(base, 0.065, 4)
    smooth(base)
    objs.append(base)

    # Inner dark recess + glowing golden interior plane at top of base
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.33))
    recess = bpy.context.active_object
    recess.scale = (1.18, 0.74, 0.08)
    recess.data.materials.append(navy_trim)
    objs.append(recess)

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, -0.04, 0.376))
    glow_plane = bpy.context.active_object
    glow_plane.scale = (1.16, 0.72, 1.0)
    glow_plane.data.materials.append(inner_glow)
    objs.append(glow_plane)

    # Warm interior treasure light spilling onto the rim and coins
    bpy.ops.object.light_add(type="POINT", location=(0.0, -0.15, 0.56))
    chest_light = bpy.context.active_object
    chest_light.data.energy = 12.0
    chest_light.data.color = (1.0, 0.76, 0.20)
    chest_light.data.shadow_soft_size = 0.22
    objs.append(chest_light)

    # Sculpted 3D gold coins peeking prominently out from the ajar chest opening
    coin_specs = [
        (-0.30, -0.26, 0.45, (math.radians(72), math.radians(16), math.radians(-18))),
        (-0.08, -0.30, 0.49, (math.radians(78), math.radians(-10), math.radians(8))),
        (0.16, -0.28, 0.47, (math.radians(70), math.radians(22), math.radians(16))),
        (0.35, -0.22, 0.44, (math.radians(76), math.radians(-18), math.radians(-22))),
        (-0.20, -0.14, 0.54, (math.radians(84), math.radians(6), math.radians(28))),
        (0.06, -0.15, 0.55, (math.radians(82), math.radians(-8), math.radians(-10))),
        (0.24, -0.12, 0.51, (math.radians(66), math.radians(12), math.radians(-14))),
    ]
    for loc, rot in [(c[:3], c[3]) for c in coin_specs]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.145, depth=0.048, location=loc)
        coin = bpy.context.active_object
        coin.rotation_euler = rot
        coin.data.materials.append(coin_gold)
        add_bevel(coin, 0.012, 2)
        smooth(coin)
        objs.append(coin)

    # Thick satin-gold upper rim around chest base (slightly below glow_plane so interior shines cleanly)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.31))
    rim = bpy.context.active_object
    rim.scale = (1.42, 0.98, 0.11)
    rim.data.materials.append(gold)
    add_bevel(rim, 0.025, 3)
    smooth(rim)
    objs.append(rim)

    # Vertical gold straps on base + front/back rivets
    for x in (-0.43, 0.43):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0.0, 0.03))
        strap = bpy.context.active_object
        strap.scale = (0.16, 0.98, 0.69)
        strap.data.materials.append(gold)
        add_bevel(strap, 0.025, 3)
        smooth(strap)
        objs.append(strap)

        for rz in (-0.16, 0.16):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.036, location=(x, -0.495, rz))
            rv = bpy.context.active_object
            rv.data.materials.append(gold)
            smooth(rv)
            objs.append(rv)

    def make_half_arch(name, radius, width_x, z_scale=0.76, segs=32, z_base=0.40):
        bm = bmesh.new()
        half_x = width_x * 0.5
        left_verts, right_verts = [], []
        for i in range(segs + 1):
            ang = math.pi * (1.0 - i / segs)  # pi (back +Y) -> 0 (front -Y)
            vy = -math.cos(ang) * radius
            vz = z_base + math.sin(ang) * radius * z_scale
            left_verts.append(bm.verts.new((-half_x, vy, vz)))
            right_verts.append(bm.verts.new((half_x, vy, vz)))
        bm.faces.new(left_verts)
        bm.faces.new(list(reversed(right_verts)))
        for i in range(segs):
            bm.faces.new([left_verts[i], right_verts[i], right_verts[i + 1], left_verts[i + 1]])
        # Flat underside closure strictly at z_base so nothing hangs below the lid rim
        bm.faces.new([left_verts[-1], right_verts[-1], right_verts[0], left_verts[0]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    # Hinged pivot at back top edge so lid opens cleanly at -26 degrees
    bpy.ops.object.empty_add(location=(0.0, 0.46, 0.40))
    lid_pivot = bpy.context.active_object
    lid_pivot.name = "ChestLidPivot"
    objs.append(lid_pivot)

    lid_parts = []
    lid = make_half_arch("ChestLidArch", radius=0.46, width_x=1.34, z_scale=0.76, segs=32, z_base=0.41)
    lid.data.materials.append(sapphire)
    add_bevel(lid, 0.04, 3)
    smooth(lid)
    lid_parts.append(lid)

    # Gold lid rim lip + arched gold straps with rivets (strictly above z=0.40)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.415))
    lid_lip = bpy.context.active_object
    lid_lip.scale = (1.40, 0.96, 0.075)
    lid_lip.data.materials.append(gold)
    add_bevel(lid_lip, 0.02, 3)
    smooth(lid_lip)
    lid_parts.append(lid_lip)

    for x in (-0.43, 0.43):
        lb = make_half_arch(f"ChestLidBand_{x:.2f}", radius=0.485, width_x=0.16, z_scale=0.78, segs=28, z_base=0.41)
        lb.location.x = x
        lb.data.materials.append(gold)
        add_bevel(lb, 0.018, 2)
        smooth(lb)
        lid_parts.append(lb)

        for ang_deg in (28, 90, 152):
            ang = math.radians(ang_deg)
            ry = -math.cos(ang) * 0.485
            rz = 0.41 + math.sin(ang) * 0.485 * 0.78
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.036, location=(x, ry, rz))
            rv = bpy.context.active_object
            rv.data.materials.append(gold)
            smooth(rv)
            lid_parts.append(rv)

    for p in lid_parts:
        # Keep world transform relative to back hinge by adjusting local Y/Z offset before parenting
        p.location.y -= 0.46
        p.location.z -= 0.40
        p.parent = lid_pivot
        objs.append(p)

    # Open lid cleanly (-26 deg around X tilts front edge UP, exposing coins & golden glow)
    lid_pivot.rotation_euler = (math.radians(-26), 0.0, 0.0)

    # Front sculpted gold lock plate + beveled glowing cyan diamond gem
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.51, 0.25))
    lock_plate = bpy.context.active_object
    lock_plate.scale = (0.34, 0.11, 0.36)
    lock_plate.data.materials.append(gold)
    add_bevel(lock_plate, 0.035, 3)
    smooth(lock_plate)
    objs.append(lock_plate)

    bpy.ops.mesh.primitive_cube_add(size=0.17, location=(0.0, -0.57, 0.25))
    gem = bpy.context.active_object
    gem.scale = (1.0, 0.42, 1.15)
    gem.rotation_euler = (0.0, math.radians(45), 0.0)
    gem.data.materials.append(cyan_gem)
    add_bevel(gem, 0.02, 2)
    objs.append(gem)

    # Parent entire chest to root for clean studio 3/4 turn
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.25))
    chest_root = bpy.context.active_object
    chest_root.name = "PilotChestRoot"
    for o in objs:
        if o.parent is None:
            o.parent = chest_root
    chest_root.rotation_euler = (0.0, 0.0, math.radians(20))
    objs.append(chest_root)
    attach_col(objs, col)


def make_beveled_shield(name, pts, depth, z_offset=0.28):
    bm = bmesh.new()
    front = [bm.verts.new((x, -depth * 0.5, z + z_offset)) for x, z in pts]
    back = [bm.verts.new((x, depth * 0.5, z + z_offset)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new([front[i], back[i], back[ni], front[ni]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_pilot_crest_diamond(col):
    """3. Pilot_CrestDiamond: Layered heraldic gold/sapphire shield + 3D swept wings + diamond crystal."""
    gold = make_gold_pbr("CrestRoyalGold")
    silver_gold = make_silver_gold_pbr("CrestWingAlloy")
    sapphire_stone = make_ceramic_pbr("CrestEnameledSapphire", (0.07, 0.16, 0.42), roughness=0.22, metallic=0.14, coat=0.72, em_strength=0.04)
    cyan_diamond = make_crystal_pbr("CrestDiamondCore", (0.07, 0.66, 0.98), em_strength=0.22)
    cyan_bright = make_crystal_pbr("CrestDiamondTable", (0.36, 0.90, 1.0), em_strength=0.28)

    objs = []

    # Outer gold heraldic shield with sculpted top crown peaks
    outer_pts = [
        (-0.68, 0.50),
        (-0.36, 0.66),
        (-0.18, 0.60),
        (0.0, 0.78),
        (0.18, 0.60),
        (0.36, 0.66),
        (0.68, 0.50),
        (0.62, -0.10),
        (0.36, -0.54),
        (0.0, -0.78),
        (-0.36, -0.54),
        (-0.62, -0.10),
    ]
    rim = make_beveled_shield("CrestOuterGold", outer_pts, depth=0.17)
    rim.data.materials.append(gold)
    add_bevel(rim, 0.032, 3)
    smooth(rim)
    objs.append(rim)

    # Recessed dark-sapphire enameled inner shield
    inner_pts = [
        (-0.54, 0.41),
        (-0.28, 0.52),
        (0.0, 0.60),
        (0.28, 0.52),
        (0.54, 0.41),
        (0.49, -0.08),
        (0.28, -0.44),
        (0.0, -0.62),
        (-0.28, -0.44),
        (-0.49, -0.08),
    ]
    core = make_beveled_shield("CrestInnerSapphire", inner_pts, depth=0.22)
    core.data.materials.append(sapphire_stone)
    add_bevel(core, 0.025, 3)
    smooth(core)
    objs.append(core)

    def make_swept_feather(name, side, z_base, length_x, chord_z, arch_z, y_off):
        """Sculpted tapered 3D aerodynamic wing feather via bmesh (non-boxy AAA silhouette)."""
        bm = bmesh.new()
        # Stations along wing span: (u, width_factor, lift_factor, thick_factor)
        stations = [
            (0.00, 0.58, 0.00, 0.95),
            (0.24, 1.00, 0.16, 1.00),
            (0.55, 0.90, 0.44, 0.88),
            (0.82, 0.54, 0.78, 0.62),
            (1.00, 0.12, 1.00, 0.25),
        ]
        rings = []
        for u, wf, lf, tf in stations:
            px = side * (0.46 + u * length_x)
            pz = z_base + lf * arch_z
            py = y_off + u * 0.14  # gentle backward sweep
            hz = chord_z * wf * 0.5
            hy = 0.055 * tf
            # Diamond-beveled airfoil cross-section (4 verts around centerline)
            ring = [
                bm.verts.new((px, py - hy, pz)),           # front ridge
                bm.verts.new((px, py, pz + hz)),           # top edge
                bm.verts.new((px, py + hy, pz)),           # back ridge
                bm.verts.new((px, py, pz - hz * 0.82)),    # bottom edge
            ]
            rings.append(ring)
        for i in range(len(rings) - 1):
            r0, r1 = rings[i], rings[i + 1]
            for j in range(4):
                nj = (j + 1) % 4
                bm.faces.new([r0[j], r0[nj], r1[nj], r1[j]])
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    # Swept layered 3D wings (3 sculpted tapered feathers per side in silver-gold & royal gold)
    feather_specs = [
        # (z_base, length_x, chord_z, arch_z, y_off)
        (0.46, 0.72, 0.24, 0.34, 0.03),
        (0.28, 0.58, 0.20, 0.18, 0.06),
        (0.11, 0.44, 0.17, 0.04, 0.09),
    ]
    for side in (-1, 1):
        for idx, (fz, flen, fw, arch, fy) in enumerate(feather_specs):
            feather = make_swept_feather(
                f"CrestFeather_{'L' if side < 0 else 'R'}_{idx}",
                side, fz, flen, fw, arch, fy,
            )
            feather.data.materials.append(silver_gold if idx % 2 == 0 else gold)
            add_bevel(feather, 0.018, 2)
            smooth(feather)
            objs.append(feather)

    # Raised multi-faceted 8-sided diamond core centerpiece built cleanly via bmesh
    bm = bmesh.new()
    n = 8
    table_r, girdle_r = 0.24, 0.42
    table_y, girdle_y, back_y = -0.24, -0.14, -0.04
    cz = 0.29
    v_table = [bm.verts.new((math.cos(i * 2 * math.pi / n) * table_r, table_y, cz + math.sin(i * 2 * math.pi / n) * table_r)) for i in range(n)]
    v_girdle = [bm.verts.new((math.cos(i * 2 * math.pi / n) * girdle_r, girdle_y, cz + math.sin(i * 2 * math.pi / n) * girdle_r)) for i in range(n)]
    v_back = bm.verts.new((0.0, back_y, cz))

    f_table = bm.faces.new(v_table)
    f_table.material_index = 1
    for i in range(n):
        ni = (i + 1) % n
        f_bezel = bm.faces.new([v_girdle[i], v_girdle[ni], v_table[ni], v_table[i]])
        f_bezel.material_index = 0
        f_pav = bm.faces.new([v_girdle[ni], v_girdle[i], v_back])
        f_pav.material_index = 0

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    dmesh = bpy.data.meshes.new("CrestDiamondCenterMesh")
    bm.to_mesh(dmesh)
    bm.free()

    dobj = bpy.data.objects.new("CrestDiamondCenter", dmesh)
    bpy.context.collection.objects.link(dobj)
    dobj.data.materials.append(cyan_diamond)
    dobj.data.materials.append(cyan_bright)
    dobj.scale = (1.0, 1.0, 1.18)
    objs.append(dobj)

    attach_col(objs, col)


def render_pilot(col, filename, res, cam_type, cam_loc, target, ortho_scale=1.18):
    for c in bpy.data.collections:
        if c.name.startswith("Pilot_"):
            c.hide_render = (c != col)
            c.hide_viewport = (c != col)

    scene = bpy.context.scene
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    cam = scene.camera
    cam.location = Vector(cam_loc)
    cam.data.type = cam_type
    if cam_type == "ORTHO":
        cam.data.ortho_scale = ortho_scale
    else:
        cam.data.lens = 50
    cam.rotation_euler = (Vector(target) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()

    out_path = os.path.join(OUT_DIR, filename)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {filename}: {os.path.getsize(out_path)} bytes")


def main():
    clear_scene()
    setup_aaa_studio()

    col_block = bpy.data.collections.new("Pilot_BlockSky")
    col_chest = bpy.data.collections.new("Pilot_Chest")
    col_crest = bpy.data.collections.new("Pilot_CrestDiamond")
    bpy.context.scene.collection.children.link(col_block)
    bpy.context.scene.collection.children.link(col_chest)
    bpy.context.scene.collection.children.link(col_crest)

    build_pilot_block_sky(col_block)
    build_pilot_chest(col_chest)
    build_pilot_crest_diamond(col_crest)

    blend_path = os.path.join(ART_DIR, "kuboclash_aaa_pilot.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved .blend source: {blend_path}")

    # 1. Tile (256x256, Orthographic centered)
    render_pilot(col_block, "aaa-pilot-block-sky.webp", 256, "ORTHO", (0.0, -4.0, 0.0), (0.0, 0.0, 0.0), ortho_scale=1.18)
    # 2. Chest (512x512, Perspective 50mm)
    render_pilot(col_chest, "aaa-pilot-chest.webp", 512, "PERSP", (0.28, -4.35, 1.38), (0.0, 0.0, 0.30))
    # 3. Diamond Crest (512x512, Perspective 50mm)
    render_pilot(col_crest, "aaa-pilot-crest-diamond.webp", 512, "PERSP", (0.0, -5.0, 0.55), (0.0, 0.0, 0.24))


if __name__ == "__main__":
    main()
