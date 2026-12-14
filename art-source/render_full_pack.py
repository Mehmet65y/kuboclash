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


def setup_unified_studio():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 88

    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = -0.22

    if not scene.world:
        scene.world = bpy.data.worlds.new("KuboStudioWorld")
    scene.world.use_nodes = True
    bg = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs[0].default_value = (0.20, 0.30, 0.54, 1.0)
        bg.inputs[1].default_value = 0.85

    cam_loc = Vector((0.0, -4.1, 1.35))
    target = Vector((0.0, 0.0, 0.35))
    bpy.ops.object.camera_add(location=cam_loc)
    cam = bpy.context.active_object
    cam.name = "StudioCamera"
    cam.data.type = "PERSP"
    cam.data.lens = 50
    cam.rotation_euler = (target - cam_loc).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    def add_area(name, loc, energy, size, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (target - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return l

    add_area("KeyLight_135", (-2.2, -2.6, 3.3), 210, 2.2, (1.0, 0.97, 0.90))
    add_area("FillLight_Sapphire", (2.4, -2.4, 1.2), 95, 3.0, (0.55, 0.78, 1.0))
    add_area("RimLight", (0.4, 2.6, 2.5), 180, 1.9, (1.0, 0.92, 0.72))


def make_mat(name, rgb, roughness=0.30, metallic=0.06, coat=0.38, em_strength=0.08):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_strength
    return mat


def add_bevel(obj, width=0.035, segments=3):
    m = obj.modifiers.new(name="Bevel", type="BEVEL")
    m.width = width
    m.segments = segments


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def attach_col(objs, col):
    for obj in objs:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)


def make_shield_mesh(name, scale_xy, depth):
    bm = bmesh.new()
    pts = [
        (-0.66, 0.56), (0.0, 0.72), (0.66, 0.56), (0.62, -0.10),
        (0.36, -0.54), (0.0, -0.78), (-0.36, -0.54), (-0.62, -0.10),
    ]
    front = [bm.verts.new((x * scale_xy, -depth * 0.5, z * scale_xy + 0.30)) for x, z in pts]
    back = [bm.verts.new((x * scale_xy, depth * 0.5, z * scale_xy + 0.30)) for x, z in pts]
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


def build_powerup_bomb(col):
    obsidian = make_mat("BombNavy", (0.08, 0.12, 0.28), roughness=0.24, metallic=0.22, coat=0.55, em_strength=0.03)
    gold = make_mat("BombGold", (1.0, 0.75, 0.12), roughness=0.20, metallic=0.62, coat=0.5, em_strength=0.12)
    spark = make_mat("BombSpark", (1.0, 0.55, 0.10), roughness=0.12, coat=0.8, em_strength=0.95)
    objs = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.62, location=(0, 0, 0.24))
    b = bpy.context.active_object; b.data.materials.append(obsidian); smooth(b); objs.append(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.22, depth=0.22, location=(0.18, 0, 0.82))
    cap = bpy.context.active_object; cap.rotation_euler = (0, math.radians(18), 0); cap.data.materials.append(gold); add_bevel(cap, 0.02, 2); smooth(cap); objs.append(cap)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.055, depth=0.28, location=(0.28, 0, 1.02))
    fuse = bpy.context.active_object; fuse.rotation_euler = (0, math.radians(28), 0); fuse.data.materials.append(gold); smooth(fuse); objs.append(fuse)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.16, location=(0.36, 0, 1.16))
    sp = bpy.context.active_object; sp.data.materials.append(spark); objs.append(sp)
    attach_col(objs, col)


def build_powerup_ice(col):
    ice = make_mat("IceCrystal", (0.28, 0.88, 1.0), roughness=0.08, metallic=0.18, coat=0.95, em_strength=0.28)
    core = make_mat("IceCore", (0.05, 0.52, 0.92), roughness=0.14, metallic=0.22, coat=0.85, em_strength=0.18)
    objs = []
    for loc, scale, rot, mat in [
        ((0, 0, 0.34), (0.42, 0.42, 0.78), (0.08, -0.06, 0.2), ice),
        ((-0.34, -0.05, 0.20), (0.26, 0.26, 0.54), (0.12, -0.42, 0.3), core),
        ((0.34, 0.05, 0.18), (0.24, 0.24, 0.50), (-0.08, 0.44, -0.2), ice),
    ]:
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=1.0, radius2=0.18, depth=1.0, location=loc)
        c = bpy.context.active_object; c.scale = scale; c.rotation_euler = rot; c.data.materials.append(mat); objs.append(c)
    attach_col(objs, col)


def build_powerup_prism(col):
    gold = make_mat("PrismGold", (1.0, 0.78, 0.16), roughness=0.18, metallic=0.60, coat=0.6, em_strength=0.14)
    prism = make_mat("PrismCore", (0.22, 0.86, 1.0), roughness=0.08, metallic=0.25, coat=0.95, em_strength=0.38)
    objs = []
    bpy.ops.mesh.primitive_torus_add(major_radius=0.64, minor_radius=0.08, location=(0, 0, 0.34))
    r1 = bpy.context.active_object; r1.rotation_euler = (math.radians(74), math.radians(18), 0); r1.data.materials.append(gold); smooth(r1); objs.append(r1)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.44, location=(0, 0, 0.34))
    c = bpy.context.active_object; c.scale = (0.88, 0.88, 1.18); c.data.materials.append(prism); objs.append(c)
    attach_col(objs, col)


def build_trophy_royal(col):
    gold = make_mat("TrophyGold", (1.0, 0.74, 0.10), roughness=0.18, metallic=0.65, coat=0.55, em_strength=0.14)
    navy = make_mat("TrophyPedestal", (0.09, 0.16, 0.36), roughness=0.28, metallic=0.12, coat=0.45, em_strength=0.04)
    ruby = make_mat("TrophyRuby", (0.96, 0.16, 0.32), roughness=0.08, coat=0.9, em_strength=0.38)
    objs = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.48, depth=0.20, location=(0, 0, -0.26))
    b1 = bpy.context.active_object; b1.data.materials.append(navy); add_bevel(b1, 0.025, 3); smooth(b1); objs.append(b1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.36, depth=0.14, location=(0, 0, -0.10))
    b2 = bpy.context.active_object; b2.data.materials.append(gold); add_bevel(b2, 0.02, 2); smooth(b2); objs.append(b2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.12, depth=0.32, location=(0, 0, 0.10))
    st = bpy.context.active_object; st.data.materials.append(gold); smooth(st); objs.append(st)
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.22, radius2=0.54, depth=0.66, location=(0, 0, 0.56))
    cup = bpy.context.active_object; cup.data.materials.append(gold); add_bevel(cup, 0.03, 3); smooth(cup); objs.append(cup)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.53, minor_radius=0.05, location=(0, 0, 0.88))
    rim = bpy.context.active_object; rim.data.materials.append(gold); smooth(rim); objs.append(rim)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.28, minor_radius=0.055, location=(side * 0.52, 0, 0.60))
        h = bpy.context.active_object; h.rotation_euler = (math.radians(90), 0, 0); h.data.materials.append(gold); smooth(h); objs.append(h)
    bpy.ops.mesh.primitive_cube_add(size=0.20, location=(0, -0.43, 0.58))
    g = bpy.context.active_object; g.scale = (1.0, 0.4, 1.0); g.rotation_euler = (0, math.radians(45), 0); g.data.materials.append(ruby); add_bevel(g, 0.015, 2); objs.append(g)
    attach_col(objs, col)


def build_crown_royal(col):
    gold = make_mat("CrownGold", (1.0, 0.74, 0.10), roughness=0.18, metallic=0.62, coat=0.55, em_strength=0.14)
    velvet = make_mat("CrownVelvet", (0.72, 0.06, 0.20), roughness=0.65, metallic=0.0, coat=0.1, em_strength=0.04)
    cyan = make_mat("CrownGem", (0.20, 0.86, 1.0), roughness=0.08, coat=0.9, em_strength=0.40)
    objs = []
    bpy.ops.mesh.primitive_torus_add(major_radius=0.64, minor_radius=0.12, location=(0, 0, 0.04))
    r = bpy.context.active_object; r.data.materials.append(gold); smooth(r); objs.append(r)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, radius=0.56, location=(0, 0, 0.22))
    c = bpy.context.active_object; c.scale = (1.0, 1.0, 0.62); c.data.materials.append(velvet); smooth(c); objs.append(c)
    for i in range(6):
        ang = i * (2 * math.pi / 6)
        x, y = math.cos(ang) * 0.62, math.sin(ang) * 0.62
        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.19, radius2=0.05, depth=0.52, location=(x, y, 0.34))
        sp = bpy.context.active_object; sp.rotation_euler = (-math.sin(ang) * 0.16, math.cos(ang) * 0.16, 0); sp.data.materials.append(gold); smooth(sp); objs.append(sp)
        tx, ty = math.cos(ang) * 0.67, math.sin(ang) * 0.67
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.09, location=(tx, ty, 0.61))
        orb = bpy.context.active_object; orb.data.materials.append(gold); smooth(orb); objs.append(orb)
    bpy.ops.mesh.primitive_cube_add(size=0.18, location=(0, -0.74, 0.05))
    gm = bpy.context.active_object; gm.scale = (1.0, 0.45, 1.0); gm.rotation_euler = (0, math.radians(45), 0); gm.data.materials.append(cyan); add_bevel(gm, 0.015, 2); objs.append(gm)
    attach_col(objs, col)


def build_lucky_wheel(col):
    gold = make_mat("WheelGold", (1.0, 0.75, 0.12), roughness=0.20, metallic=0.62, coat=0.5, em_strength=0.12)
    sky = make_mat("WheelSky", (0.22, 0.74, 0.97))
    rose = make_mat("WheelRose", (0.98, 0.44, 0.52))
    emerald = make_mat("WheelEmerald", (0.20, 0.83, 0.60))
    amber = make_mat("WheelAmber", (0.98, 0.75, 0.14))
    objs = []
    bpy.ops.mesh.primitive_torus_add(major_radius=0.72, minor_radius=0.09, location=(0, 0, 0.32))
    rim = bpy.context.active_object; rim.rotation_euler = (math.radians(90), 0, 0); rim.data.materials.append(gold); smooth(rim); objs.append(rim)
    mats = [sky, amber, emerald, rose, sky, amber, emerald, rose]
    for i in range(8):
        ang = i * (2 * math.pi / 8)
        cx, cz = math.cos(ang) * 0.38, 0.32 + math.sin(ang) * 0.38
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.21, depth=0.10, location=(cx, 0.02, cz))
        seg = bpy.context.active_object; seg.rotation_euler = (math.radians(90), 0, 0); seg.data.materials.append(mats[i]); smooth(seg); objs.append(seg)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.18, depth=0.16, location=(0, -0.02, 0.32))
    hub = bpy.context.active_object; hub.rotation_euler = (math.radians(90), 0, 0); hub.data.materials.append(gold); smooth(hub); objs.append(hub)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.18, radius2=0.03, depth=0.26, location=(0, -0.06, 1.05))
    ptr = bpy.context.active_object; ptr.rotation_euler = (math.radians(180), 0, math.radians(45)); ptr.data.materials.append(gold); objs.append(ptr)
    attach_col(objs, col)


def build_piggy_bank(col):
    ceramic_rose = make_mat("PiggyCeramic", (0.98, 0.52, 0.62), roughness=0.24, metallic=0.05, coat=0.55, em_strength=0.08)
    gold = make_mat("PiggyGold", (1.0, 0.75, 0.12), roughness=0.18, metallic=0.65, coat=0.5, em_strength=0.14)
    navy = make_mat("PiggyEyes", (0.08, 0.12, 0.28), roughness=0.12, coat=0.8)
    objs = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.62, location=(0, 0, 0.26))
    body = bpy.context.active_object; body.scale = (1.16, 0.92, 0.90); body.data.materials.append(ceramic_rose); smooth(body); objs.append(body)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.22, depth=0.22, location=(-0.62, -0.14, 0.22))
    snout = bpy.context.active_object; snout.rotation_euler = (0, math.radians(90), math.radians(-14)); snout.data.materials.append(ceramic_rose); add_bevel(snout, 0.03, 2); smooth(snout); objs.append(snout)
    for lx, ly in [(-0.32, -0.22), (-0.32, 0.22), (0.32, -0.22), (0.32, 0.22)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.12, depth=0.24, location=(lx, ly, -0.22))
        leg = bpy.context.active_object; leg.data.materials.append(ceramic_rose); smooth(leg); objs.append(leg)
    for ex, ey in [(-0.34, -0.32), (-0.34, 0.18)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.07, location=(ex, ey, 0.42))
        eye = bpy.context.active_object; eye.data.materials.append(navy); smooth(eye); objs.append(eye)
    # Gold coin dropping into slot
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.26, depth=0.07, location=(0.04, 0.0, 0.88))
    coin = bpy.context.active_object; coin.rotation_euler = (math.radians(90), 0, math.radians(15)); coin.data.materials.append(gold); add_bevel(coin, 0.015, 2); smooth(coin); objs.append(coin)
    attach_col(objs, col)


def build_league_crest(col, name, rim_rgb, core_rgb, gem_rgb):
    rim_m = make_mat(f"{name}_Rim", rim_rgb, roughness=0.22, metallic=0.62, coat=0.5, em_strength=0.12)
    core_m = make_mat(f"{name}_Core", core_rgb, roughness=0.30, metallic=0.12, coat=0.45, em_strength=0.05)
    gem_m = make_mat(f"{name}_Gem", gem_rgb, roughness=0.08, metallic=0.20, coat=0.95, em_strength=0.36)
    objs = []
    rim = make_shield_mesh(f"{name}_RimMesh", 1.0, 0.16); rim.data.materials.append(rim_m); add_bevel(rim, 0.03, 2); smooth(rim); objs.append(rim)
    core = make_shield_mesh(f"{name}_CoreMesh", 0.84, 0.22); core.data.materials.append(core_m); add_bevel(core, 0.025, 2); smooth(core); objs.append(core)
    bpy.ops.mesh.primitive_cube_add(size=0.44, location=(0, -0.14, 0.34))
    gem = bpy.context.active_object; gem.scale = (1.0, 0.36, 1.15); gem.rotation_euler = (0, math.radians(45), 0); gem.data.materials.append(gem_m); add_bevel(gem, 0.03, 2); objs.append(gem)
    attach_col(objs, col)


def build_block_variant(col, name, colors):
    emblem_mat = make_mat(f"{name}_Emblem", (0.95, 0.98, 1.0), roughness=0.20, coat=0.5, em_strength=0.18)
    objs = []
    specs = [
        ((-0.42, 0.0, 0.64), make_mat(f"{name}_1", colors[0]), "dot"),
        ((-0.42, 0.0, -0.04), make_mat(f"{name}_2", colors[1]), "bar"),
        ((0.26, 0.0, -0.04), make_mat(f"{name}_3", colors[2]), "diamond"),
    ]
    for loc, mat, kind in specs:
        bpy.ops.mesh.primitive_cube_add(size=0.62, location=loc)
        cube = bpy.context.active_object; cube.data.materials.append(mat); add_bevel(cube, 0.06, 3); smooth(cube); objs.append(cube)
        ex, ey, ez = loc[0], loc[1] - 0.30, loc[2]
        if kind == "dot":
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.11, depth=0.06, location=(ex, ey, ez))
            em = bpy.context.active_object; em.rotation_euler = (math.radians(90), 0, 0)
        elif kind == "bar":
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ex, ey, ez))
            em = bpy.context.active_object; em.scale = (0.28, 0.06, 0.09); add_bevel(em, 0.015, 2)
        else:
            bpy.ops.mesh.primitive_cube_add(size=0.19, location=(ex, ey, ez))
            em = bpy.context.active_object; em.scale = (1.0, 0.32, 1.0); em.rotation_euler = (0, math.radians(45), 0); add_bevel(em, 0.015, 2)
        em.data.materials.append(emblem_mat); smooth(em); objs.append(em)
    bpy.ops.object.empty_add(location=(0, 0, 0.28))
    root = bpy.context.active_object
    for o in objs:
        o.parent = root
    root.rotation_euler = (math.radians(10), math.radians(-10), math.radians(14))
    objs.append(root)
    attach_col(objs, col)


def main():
    clear_scene()
    setup_unified_studio()

    specs = []
    def add_pack(name, filename, builder, *args):
        col = bpy.data.collections.new(f"Asset_{name}")
        bpy.context.scene.collection.children.link(col)
        builder(col, *args)
        specs.append((col, filename))

    add_pack("Bomb", "powerup-bomb.webp", build_powerup_bomb)
    add_pack("Ice", "powerup-ice.webp", build_powerup_ice)
    add_pack("Prism", "powerup-prism.webp", build_powerup_prism)
    add_pack("Trophy", "trophy-royal.webp", build_trophy_royal)
    add_pack("Crown", "crown-royal.webp", build_crown_royal)
    add_pack("Wheel", "lucky-wheel.webp", build_lucky_wheel)
    add_pack("Piggy", "piggy-bank.webp", build_piggy_bank)

    add_pack("CrestBronze", "crest-bronze.webp", build_league_crest, "Bronze", (0.80, 0.50, 0.20), (0.35, 0.18, 0.08), (0.98, 0.65, 0.28))
    add_pack("CrestSilver", "crest-silver.webp", build_league_crest, "Silver", (0.82, 0.86, 0.92), (0.24, 0.32, 0.48), (0.88, 0.95, 1.0))
    add_pack("CrestGold", "crest-gold.webp", build_league_crest, "Gold", (1.0, 0.78, 0.14), (0.38, 0.22, 0.06), (1.0, 0.92, 0.45))
    add_pack("CrestMaster", "crest-master.webp", build_league_crest, "Master", (1.0, 0.76, 0.14), (0.06, 0.34, 0.24), (0.20, 0.92, 0.58))
    add_pack("CrestGrandmaster", "crest-grandmaster.webp", build_league_crest, "Grandmaster", (1.0, 0.78, 0.16), (0.42, 0.06, 0.18), (0.98, 0.28, 0.48))
    add_pack("CrestLegend", "crest-legend.webp", build_league_crest, "Legend", (1.0, 0.80, 0.18), (0.14, 0.10, 0.34), (1.0, 0.65, 0.12))
    add_pack("CrestEmperor", "crest-emperor.webp", build_league_crest, "Emperor", (1.0, 0.84, 0.22), (0.24, 0.08, 0.42), (0.35, 0.92, 1.0))

    add_pack("BlocksGold", "block-set-gold.webp", build_block_variant, "GoldSet", [(1.0, 0.78, 0.14), (0.98, 0.58, 0.12), (0.22, 0.78, 0.98)])
    add_pack("BlocksEmerald", "block-set-emerald.webp", build_block_variant, "EmeraldSet", [(0.20, 0.84, 0.58), (0.12, 0.72, 0.78), (0.98, 0.75, 0.14)])

    blend_path = os.path.join(ART_DIR, "kuboclash_full_studio.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved full .blend: {blend_path}")

    for col, filename in specs:
        for c, _ in specs:
            c.hide_render = (c != col)
            c.hide_viewport = (c != col)
        out_path = os.path.join(OUT_DIR, filename)
        bpy.context.scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        print(f"Rendered {filename}: {os.path.getsize(out_path)} bytes")


if __name__ == "__main__":
    main()
