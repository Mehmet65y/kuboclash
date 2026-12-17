"""
KuboClash — Phase 3.1 Art Direction Comparison Renderer (Blender 5.3.1)

Renders two genuinely distinct 3D studio visual directions using identical camera
framing and unified 135-degree top-left key lighting over a deep royal-navy
studio sweep backdrop:
  - Alternative A: "Royal Gem & Forged Gold" (sharp chamfered crystal/enamel
    blocks, brilliant cut jewel inlays, brushed forged 24k gold trim)
  - Alternative B: "Artisan Glazed Ceramic & Brushed Brass" (soft pillow-beveled
    glazed porcelain/stoneware blocks, warm carved wood slats, satin brushed brass)

Outputs:
  - art-source/style_a_royal_gem.blend
  - art-source/style_b_artisan_ceramic.blend
  - docs/art-direction/style-a-royal-gem.png (+ .webp)
  - docs/art-direction/style-b-artisan-ceramic.png (+ .webp)
"""

import math
import os
import time
import bpy
import bmesh
from mathutils import Euler, Vector

REPO = r"C:\Users\Furka\.gemini\antigravity\scratch\kuboclash-repo"
ART_DIR = os.path.join(REPO, "art-source")
OUT_DIR = os.path.join(REPO, "docs", "art-direction")
os.makedirs(ART_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)


def inp(node, ident, sock_type=None):
    for prefer_visible in (True, False):
        for s in node.inputs:
            if prefer_visible and s.hide:
                continue
            if sock_type and s.type != sock_type:
                continue
            if getattr(s, "identifier", "") == ident or s.name == ident:
                return s
    return None


def out(node, ident, sock_type=None):
    for prefer_visible in (True, False):
        for s in node.outputs:
            if prefer_visible and s.hide:
                continue
            if sock_type and s.type != sock_type:
                continue
            if getattr(s, "identifier", "") == ident or s.name == ident:
                return s
    return None


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for datablock in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(datablock):
            if item.users == 0:
                datablock.remove(item)


def smooth_obj(obj):
    if obj.data and hasattr(obj.data, "polygons"):
        for poly in obj.data.polygons:
            poly.use_smooth = True


def add_bevel(obj, width=0.035, segments=4, angle_deg=30.0):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle_deg)
    mod.harden_normals = False
    return mod


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def make_collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_to_col(objs, col):
    for obj in objs:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)


def configure_render_engine(samples=48, width=960, height=540):
    scene = bpy.context.scene
    # Prefer Cycles with denoising for genuine PBR metal/ceramic/gem response; fall back to EEVEE if needed
    engine_selected = scene.render.engine
    for candidate in ("CYCLES", "BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = candidate
            engine_selected = candidate
            break
        except TypeError:
            continue

    if engine_selected == "CYCLES":
        scene.cycles.samples = samples
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = 0.025
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 6
        scene.cycles.diffuse_bounces = 2
        scene.cycles.glossy_bounces = 3
        scene.cycles.transmission_bounces = 4
        # Try GPU if available; safely stay on CPU otherwise
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            prefs.refresh_devices()
            gpu_found = False
            for compute_type in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
                try:
                    prefs.compute_device_type = compute_type
                    prefs.get_devices()
                    active_gpus = [d for d in prefs.devices if d.type == compute_type]
                    if active_gpus:
                        for d in prefs.devices:
                            d.use = (d.type == compute_type or d.type == "CPU")
                        scene.cycles.device = "GPU"
                        gpu_found = True
                        break
                except Exception:
                    continue
            if not gpu_found:
                scene.cycles.device = "CPU"
        except Exception:
            scene.cycles.device = "CPU"
    else:
        try:
            scene.eevee.taa_render_samples = samples
        except Exception:
            pass

    scene.render.film_transparent = False
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100

    # Color management: prefer AgX for filmic highlight rolloff
    for vt, lk in (
        ("AgX", "AgX - Medium High Contrast"),
        ("AgX", "None"),
        ("Filmic", "Medium High Contrast"),
        ("Standard", "None"),
    ):
        try:
            scene.view_settings.view_transform = vt
            scene.view_settings.look = lk
            scene.view_settings.exposure = 0.15 if vt == "AgX" else -0.1
            break
        except Exception:
            continue

    return engine_selected


def build_studio_world_and_lights():
    scene = bpy.context.scene
    if not scene.world:
        scene.world = bpy.data.worlds.new("KuboShowcaseWorld")
    world = scene.world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep_xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    bg = nt.nodes.new("ShaderNodeBackground")
    w_out = nt.nodes.new("ShaderNodeOutputWorld")

    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    cr.elements[0].position = 0.05
    cr.elements[0].color = (0.015, 0.032, 0.095, 1.0)
    cr.elements[1].position = 0.55
    cr.elements[1].color = (0.14, 0.24, 0.52, 1.0)
    s_band = cr.elements.new(0.72)
    s_band.color = (0.85, 0.90, 1.0, 1.0)
    s_zen = cr.elements.new(0.92)
    s_zen.color = (0.28, 0.45, 0.85, 1.0)

    inp(bg, "Strength").default_value = 0.85
    nt.links.new(out(tex_coord, "Generated"), sep_xyz.inputs[0])
    nt.links.new(out(sep_xyz, "Z"), ramp.inputs[0])
    nt.links.new(out(ramp, "Color"), bg.inputs[0])
    nt.links.new(out(bg, "Background"), w_out.inputs[0])

    # Curved Royal Navy cyclorama backdrop sweep (zero #000000 mud)
    bm = bmesh.new()
    segments = 24
    width = 16.0
    for i in range(segments + 1):
        t = i / segments
        if t < 0.45:
            y = -4.0 + (t / 0.45) * 6.5
            z = 0.0
        else:
            ang = ((t - 0.45) / 0.55) * (math.pi * 0.5)
            y = 2.5 + math.sin(ang) * 2.8
            z = (1.0 - math.cos(ang)) * 2.8 + (t - 0.72) * 3.5 * max(0.0, t - 0.72)
        v1 = bm.verts.new((-width * 0.5, y, z))
        v2 = bm.verts.new((width * 0.5, y, z))
        if i > 0:
            bm.verts.ensure_lookup_table()
            n = len(bm.verts)
            bm.faces.new((bm.verts[n - 4], bm.verts[n - 3], v2, v1))
    mesh = bpy.data.meshes.new("StudioBackdropMesh")
    bm.to_mesh(mesh)
    bm.free()
    backdrop = bpy.data.objects.new("StudioBackdrop", mesh)
    bpy.context.scene.collection.objects.link(backdrop)
    smooth_obj(backdrop)

    bg_mat = bpy.data.materials.new("RoyalNavySweepMat")
    bg_mat.use_nodes = True
    bnt = bg_mat.node_tree
    bsdf = next(n for n in bnt.nodes if n.type == "BSDF_PRINCIPLED")
    inp(bsdf, "Base Color").default_value = (0.025, 0.055, 0.165, 1.0)
    inp(bsdf, "Roughness").default_value = 0.58
    if inp(bsdf, "Specular IOR Level"):
        inp(bsdf, "Specular IOR Level").default_value = 0.32
    assign_mat(backdrop, bg_mat)

    # Camera framed comfortably with ~12% margin around all 3 hero assets & clear 3/4 top plateau view
    bpy.ops.object.camera_add(location=(0.0, -8.8, 3.25))
    cam = bpy.context.active_object
    cam.name = "ShowcaseCamera"
    cam.data.lens = 50.0
    cam.rotation_euler = (Vector((0.0, 0.0, 0.88)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    def add_area(name, loc, target, energy, size, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        light = bpy.context.active_object
        light.name = name
        light.data.energy = energy
        light.data.size = size
        light.data.color = color
        light.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return light

    target = (0.0, 0.0, 0.85)
    # 135-degree top-left key light + sapphire fill + warm rim
    add_area("KeyLight_135", (-4.8, -4.6, 6.2), target, 620.0, 2.2, (1.0, 0.96, 0.89))
    add_area("FillLight_Sapphire", (5.0, -3.6, 2.4), target, 240.0, 3.8, (0.42, 0.72, 1.0))
    add_area("RimLight_Gold", (0.5, 4.4, 4.6), target, 520.0, 2.6, (1.0, 0.90, 0.68))


# ==============================================================================
# MATERIAL FACTORIES (WITH AO CREVICE DEPTH + PROCEDURAL MICRO-DETAIL)
# ==============================================================================
def make_sculpted_material(
    name,
    base_rgb,
    crevice_rgb,
    roughness=0.22,
    metallic=0.0,
    coat=0.5,
    coat_rough=0.08,
    bump_scale=36.0,
    bump_strength=0.03,
    transmission=0.0,
    ior=1.52,
    em_strength=0.0,
    ao_dist=0.14,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    # Ambient Occlusion mixed into crevice darkening so edges & grooves pop crisply
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    inp(ao, "Distance").default_value = ao_dist

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    inp(mix_col, "A", "RGBA").default_value = (*crevice_rgb, 1.0)
    inp(mix_col, "B", "RGBA").default_value = (*base_rgb, 1.0)

    ramp_ao = nt.nodes.new("ShaderNodeValToRGB")
    ramp_ao.color_ramp.elements[0].position = 0.25
    ramp_ao.color_ramp.elements[1].position = 0.95

    nt.links.new(out(ao, "AO"), ramp_ao.inputs[0])
    nt.links.new(out(ramp_ao, "Color"), inp(mix_col, "Factor", "VALUE"))
    nt.links.new(out(mix_col, "Result", "RGBA"), inp(bsdf, "Base Color"))

    inp(bsdf, "Metallic").default_value = metallic
    inp(bsdf, "Roughness").default_value = roughness
    if inp(bsdf, "IOR"):
        inp(bsdf, "IOR").default_value = ior
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = coat
    if inp(bsdf, "Coat Roughness"):
        inp(bsdf, "Coat Roughness").default_value = coat_rough
    if inp(bsdf, "Transmission Weight") and transmission > 0.0:
        inp(bsdf, "Transmission Weight").default_value = transmission
    if inp(bsdf, "Emission Color") and em_strength > 0.0:
        inp(bsdf, "Emission Color").default_value = (*base_rgb, 1.0)
        inp(bsdf, "Emission Strength").default_value = em_strength

    if bump_strength > 0.0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        bump = nt.nodes.new("ShaderNodeBump")
        inp(noise, "Scale").default_value = bump_scale
        inp(noise, "Detail").default_value = 5.0
        inp(noise, "Roughness").default_value = 0.62
        inp(bump, "Strength").default_value = bump_strength
        inp(bump, "Distance").default_value = 0.015
        nt.links.new(out(tc, "Object"), noise.inputs[0])
        nt.links.new(out(noise, "Fac"), inp(bump, "Height"))
        nt.links.new(out(bump, "Normal"), inp(bsdf, "Normal"))

    return mat


def build_style_materials(style_key):
    if style_key == "A":
        # Alternative A: Royal Gem & Forged Gold (deep jewel saturation under AgX, glossy coat, bright 24k forged gold)
        return {
            "block_emerald": make_sculpted_material(
                "A_BlockEmerald", (0.01, 0.56, 0.24), (0.002, 0.14, 0.06),
                roughness=0.07, coat=1.0, coat_rough=0.02, bump_scale=54.0, bump_strength=0.010,
                em_strength=0.03, ao_dist=0.18,
            ),
            "block_sky": make_sculpted_material(
                "A_BlockSky", (0.015, 0.32, 0.92), (0.004, 0.06, 0.26),
                roughness=0.07, coat=1.0, coat_rough=0.02, bump_scale=54.0, bump_strength=0.010,
                em_strength=0.03, ao_dist=0.18,
            ),
            "emblem": make_sculpted_material(
                "A_EmblemGoldTrim", (0.98, 0.86, 0.42), (0.42, 0.26, 0.05),
                roughness=0.14, metallic=0.92, coat=0.6, coat_rough=0.04, bump_strength=0.0,
            ),
            "chest_body": make_sculpted_material(
                "A_ChestSapphireEnamel", (0.03, 0.16, 0.62), (0.01, 0.04, 0.20),
                roughness=0.12, coat=0.95, coat_rough=0.04, bump_scale=30.0, bump_strength=0.018,
            ),
            "chest_trim": make_sculpted_material(
                "A_ForgedGold", (0.98, 0.70, 0.10), (0.36, 0.20, 0.02),
                roughness=0.16, metallic=0.98, coat=0.45, coat_rough=0.05, bump_scale=44.0, bump_strength=0.020,
            ),
            "gem_main": make_sculpted_material(
                "A_CrownDiamond", (0.05, 0.82, 1.0), (0.01, 0.28, 0.56),
                roughness=0.02, coat=1.0, coat_rough=0.01, transmission=0.45, ior=2.2, em_strength=0.22, bump_strength=0.0,
            ),
            "crest_plate": make_sculpted_material(
                "A_CrestCrimson", (0.62, 0.03, 0.14), (0.18, 0.01, 0.04),
                roughness=0.12, coat=0.95, coat_rough=0.03, bump_scale=40.0, bump_strength=0.012,
            ),
            "wing_light": make_sculpted_material(
                "A_WingPlatinum", (0.86, 0.91, 0.98), (0.28, 0.36, 0.54),
                roughness=0.14, metallic=0.96, coat=0.5, bump_scale=46.0, bump_strength=0.015,
            ),
            "coin": make_sculpted_material(
                "A_CoinGold", (1.0, 0.76, 0.14), (0.45, 0.26, 0.03),
                roughness=0.14, metallic=0.98, coat=0.35, bump_scale=60.0, bump_strength=0.012,
            ),
            "glow_core": make_sculpted_material(
                "A_GlowCore", (1.0, 0.74, 0.18), (0.85, 0.42, 0.04),
                roughness=0.3, em_strength=2.8, bump_strength=0.0,
            ),
            "bevel_w": 0.030,
            "block_bevel": 0.046,
        }
    else:
        # Alternative B: Artisan Glazed Ceramic & Brushed Brass (warm stoneware porcelain, tactile clay-grain, carved walnut & satin brass)
        return {
            "block_emerald": make_sculpted_material(
                "B_CeramicJade", (0.06, 0.50, 0.36), (0.02, 0.20, 0.14),
                roughness=0.28, coat=0.45, coat_rough=0.16, bump_scale=22.0, bump_strength=0.055,
                em_strength=0.0, ao_dist=0.22,
            ),
            "block_sky": make_sculpted_material(
                "B_CeramicCobalt", (0.08, 0.36, 0.74), (0.02, 0.14, 0.32),
                roughness=0.28, coat=0.45, coat_rough=0.16, bump_scale=22.0, bump_strength=0.055,
                em_strength=0.0, ao_dist=0.22,
            ),
            "emblem": make_sculpted_material(
                "B_PorcelainIvory", (0.94, 0.90, 0.80), (0.50, 0.45, 0.38),
                roughness=0.34, metallic=0.0, coat=0.25, coat_rough=0.18, bump_scale=28.0, bump_strength=0.035,
            ),
            "chest_body": make_sculpted_material(
                "B_WalnutCraftWood", (0.34, 0.15, 0.06), (0.11, 0.04, 0.015),
                roughness=0.46, coat=0.18, coat_rough=0.25, bump_scale=15.0, bump_strength=0.075,
            ),
            "chest_trim": make_sculpted_material(
                "B_BrushedBrass", (0.82, 0.60, 0.22), (0.32, 0.20, 0.06),
                roughness=0.34, metallic=0.86, coat=0.15, coat_rough=0.20, bump_scale=38.0, bump_strength=0.042,
            ),
            "gem_main": make_sculpted_material(
                "B_TealCabochon", (0.06, 0.64, 0.62), (0.02, 0.24, 0.24),
                roughness=0.14, coat=0.75, coat_rough=0.06, transmission=0.15, ior=1.65, em_strength=0.04, bump_strength=0.01,
            ),
            "crest_plate": make_sculpted_material(
                "B_StoneSlateBlue", (0.10, 0.24, 0.52), (0.03, 0.08, 0.22),
                roughness=0.36, coat=0.25, coat_rough=0.22, bump_scale=28.0, bump_strength=0.050,
            ),
            "wing_light": make_sculpted_material(
                "B_PorcelainWings", (0.90, 0.87, 0.80), (0.44, 0.40, 0.34),
                roughness=0.32, metallic=0.05, coat=0.30, bump_scale=28.0, bump_strength=0.038,
            ),
            "coin": make_sculpted_material(
                "B_SatinBrassCoin", (0.86, 0.64, 0.24), (0.38, 0.24, 0.07),
                roughness=0.30, metallic=0.88, coat=0.12, bump_scale=44.0, bump_strength=0.032,
            ),
            "glow_core": make_sculpted_material(
                "B_WarmLantern", (1.0, 0.80, 0.36), (0.78, 0.48, 0.10),
                roughness=0.4, em_strength=1.5, bump_strength=0.0,
            ),
            "bevel_w": 0.050,
            "block_bevel": 0.088,
        }


# ==============================================================================
# HERO ASSET BUILDERS
# ==============================================================================
def build_block_stack(col, mats, origin_x=-1.92):
    """Left hero: two 6-face sculpted beveled blocks with recessed plateau frames & crisp inlaid emblems."""
    specs = [
        ("HeroBlock_Bottom", (origin_x - 0.12, 0.16, 0.44), 0.38, mats["block_sky"], "ring"),
        ("HeroBlock_Top", (origin_x + 0.12, -0.02, 1.32), -0.34, mats["block_emerald"], "diamond"),
    ]
    objs = []
    for name, loc, rot_z, mat, emblem_kind in specs:
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=0.86)
        # Carve recessed step on all 6 faces so front, side, and top faces catch 135-deg studio rim highlights
        all_faces = list(bm.faces)
        bmesh.ops.inset_individual(bm, faces=all_faces, thickness=0.075, depth=-0.022)
        inner_faces = [f for f in bm.faces if f.calc_area() < 0.52 and f.calc_area() > 0.30]
        if inner_faces:
            bmesh.ops.inset_individual(bm, faces=inner_faces, thickness=0.035, depth=0.018)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(name + "Mesh")
        bm.to_mesh(mesh)
        bm.free()

        blk = bpy.data.objects.new(name, mesh)
        blk.location = loc
        blk.rotation_euler = (0.0, 0.0, rot_z)
        bpy.context.scene.collection.objects.link(blk)
        add_bevel(blk, width=mats["block_bevel"], segments=4, angle_deg=22.0)
        smooth_obj(blk)
        assign_mat(blk, mat)
        objs.append(blk)

        # Inlaid 3D emblem sitting cleanly in top plateau
        emb_z = loc[2] + 0.422
        if emblem_kind == "diamond":
            bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.18, depth=0.055, location=(loc[0], loc[1], emb_z))
            emb = bpy.context.active_object
            emb.rotation_euler = (0.0, 0.0, rot_z + math.pi * 0.25)
        else:
            bpy.ops.mesh.primitive_torus_add(
                major_radius=0.15, minor_radius=0.038, major_segments=28, minor_segments=12,
                location=(loc[0], loc[1], emb_z)
            )
            emb = bpy.context.active_object
            emb.rotation_euler = (0.0, 0.0, rot_z)
        emb.name = f"{name}_Emblem"
        add_bevel(emb, width=0.008, segments=2)
        smooth_obj(emb)
        assign_mat(emb, mats["emblem"])
        objs.append(emb)

    link_to_col(objs, col)


def build_faceted_gem(name, location, scale, rot_euler, mat):
    """Multi-faceted cut jewel (crown table + 8-facet pavilion)."""
    bm = bmesh.new()
    segs = 8
    r_outer = 1.0
    r_table = 0.56
    z_table = 0.34
    z_girdle = 0.06
    z_culet = -0.58

    table_vs = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_table, math.sin(2 * math.pi * i / segs) * r_table, z_table)) for i in range(segs)]
    girdle_vs = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_outer, math.sin(2 * math.pi * i / segs) * r_outer, z_girdle)) for i in range(segs)]
    girdle_bot = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_outer, math.sin(2 * math.pi * i / segs) * r_outer, -z_girdle)) for i in range(segs)]
    culet = bm.verts.new((0.0, 0.0, z_culet))

    bm.faces.new(table_vs)
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((girdle_vs[i], girdle_vs[ni], table_vs[ni], table_vs[i]))
        bm.faces.new((girdle_bot[i], girdle_bot[ni], girdle_vs[ni], girdle_vs[i]))
        bm.faces.new((culet, girdle_bot[ni], girdle_bot[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.scale = scale
    obj.rotation_euler = rot_euler
    bpy.context.scene.collection.objects.link(obj)
    assign_mat(obj, mat)
    return obj


def build_hero_chest(col, mats, origin_x=0.0):
    """Center hero: arched chest with feet, curved lid bands, rivets, lock gem & gold coins."""
    objs = []
    # Lower wooden/enamel chest box (hollowed top via inset+extrude)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(origin_x, 0.0, 0.42))
    base = bpy.context.active_object
    base.name = "HeroChest_Box"
    base.scale = (1.32, 0.90, 0.68)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(base, width=mats["bevel_w"], segments=4)
    smooth_obj(base)
    assign_mat(base, mats["chest_body"])
    objs.append(base)

    # 4 corner feet
    for fx in (-0.54, 0.54):
        for fy in (-0.34, 0.34):
            bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.10, depth=0.10, location=(origin_x + fx, fy, 0.05))
            foot = bpy.context.active_object
            foot.name = f"ChestFoot_{fx}_{fy}"
            add_bevel(foot, width=0.015, segments=2)
            smooth_obj(foot)
            assign_mat(foot, mats["chest_trim"])
            objs.append(foot)

    # Vertical forged straps + rivets on front/back
    for sx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(origin_x + sx, 0.0, 0.43))
        strap = bpy.context.active_object
        strap.scale = (0.14, 0.95, 0.70)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(strap, width=0.018, segments=3)
        smooth_obj(strap)
        assign_mat(strap, mats["chest_trim"])
        objs.append(strap)

        for rz in (0.20, 0.56):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.032, location=(origin_x + sx, -0.475, rz))
            riv = bpy.context.active_object
            riv.scale = (1.0, 0.55, 1.0)
            smooth_obj(riv)
            assign_mat(riv, mats["chest_trim"])
            objs.append(riv)

    # Gold top rim lip around opening
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(origin_x, 0.0, 0.76))
    rim = bpy.context.active_object
    rim.scale = (1.38, 0.96, 0.08)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(rim, width=0.02, segments=3)
    smooth_obj(rim)
    assign_mat(rim, mats["chest_trim"])
    objs.append(rim)

    # Glowing coin bed + overflowing beveled gold coins clearly visible inside open rim
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(origin_x, -0.05, 0.80))
    glow = bpy.context.active_object
    glow.scale = (1.10, 0.66, 0.03)
    assign_mat(glow, mats["glow_core"])
    objs.append(glow)

    coin_coords = [
        (-0.34, -0.14, 0.89, 0.35, 0.25), (-0.15, -0.08, 0.96, -0.2, 0.45),
        (0.05, -0.15, 1.00, 0.28, -0.3), (0.25, -0.09, 0.94, -0.35, 0.25),
        (0.39, -0.16, 0.88, 0.18, -0.22), (-0.05, -0.24, 0.90, 0.55, 0.12),
        (0.16, -0.25, 0.89, -0.3, -0.4),
    ]
    for idx, (cx, cy, cz, rx, ry) in enumerate(coin_coords):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.14, depth=0.042, location=(origin_x + cx, cy, cz))
        c = bpy.context.active_object
        c.name = f"ChestCoin_{idx}"
        c.rotation_euler = (rx + 0.55, ry, idx * 0.6)
        add_bevel(c, width=0.009, segments=2)
        smooth_obj(c)
        assign_mat(c, mats["coin"])
        objs.append(c)

    # Hinged barrel lid tilted BACKWARD/UPWARD (-54 deg around back hinge y=+0.45) to reveal glow & coins
    pivot = Vector((origin_x, 0.45, 0.79))
    tilt_deg = -54.0
    tilt_rad = math.radians(tilt_deg)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.45, depth=1.32, location=(origin_x, 0.0, 0.80))
    lid = bpy.context.active_object
    lid.name = "HeroChest_Lid"
    lid.rotation_euler = (0.0, math.pi * 0.5, 0.0)
    bpy.ops.object.transform_apply(rotation=True)
    # Trim bottom half of cylinder via bisect
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(lid.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_inner=False, clear_outer=True)
    bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])
    bmesh.update_edit_mesh(lid.data)
    bpy.ops.object.mode_set(mode="OBJECT")
    add_bevel(lid, width=mats["bevel_w"], segments=4)
    smooth_obj(lid)
    assign_mat(lid, mats["chest_body"])
    # Rotate lid backward around back hinge
    lid.location -= pivot
    lid.rotation_euler = (tilt_rad, 0.0, 0.0)
    lid.location.rotate(Euler((tilt_rad, 0.0, 0.0)))
    lid.location += pivot
    objs.append(lid)

    # Curved metal lid bands matching barrel lid
    for sx in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.475, depth=0.14, location=(origin_x + sx, 0.0, 0.80))
        band = bpy.context.active_object
        band.rotation_euler = (0.0, math.pi * 0.5, 0.0)
        bpy.ops.object.transform_apply(rotation=True)
        bpy.ops.object.mode_set(mode="EDIT")
        bm = bmesh.from_edit_mesh(band.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_inner=False, clear_outer=True)
        bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])
        bmesh.update_edit_mesh(band.data)
        bpy.ops.object.mode_set(mode="OBJECT")
        add_bevel(band, width=0.015, segments=3)
        smooth_obj(band)
        assign_mat(band, mats["chest_trim"])
        band.location -= pivot
        band.rotation_euler = (tilt_rad, 0.0, 0.0)
        band.location.rotate(Euler((tilt_rad, 0.0, 0.0)))
        band.location += pivot
        objs.append(band)

    # Front lock escutcheon + faceted diamond jewel
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(origin_x, -0.49, 0.70))
    lock = bpy.context.active_object
    lock.scale = (0.28, 0.09, 0.30)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(lock, width=0.022, segments=3)
    smooth_obj(lock)
    assign_mat(lock, mats["chest_trim"])
    objs.append(lock)

    lock_gem = build_faceted_gem(
        "HeroChest_LockGem",
        (origin_x, -0.54, 0.70),
        (0.11, 0.11, 0.12),
        (math.pi * 0.5, 0.0, 0.0),
        mats["gem_main"],
    )
    objs.append(lock_gem)
    link_to_col(objs, col)


def make_shield_mesh(name, scale_xy, depth):
    bm = bmesh.new()
    pts = [
        (0.0, 0.88),
        (0.58, 0.74),
        (0.72, 0.58),
        (0.64, -0.08),
        (0.42, -0.54),
        (0.0, -0.92),
        (-0.42, -0.54),
        (-0.64, -0.08),
        (-0.72, 0.58),
        (-0.58, 0.74),
    ]
    front_vs = [bm.verts.new((x * scale_xy, -depth * 0.5, y * scale_xy)) for (x, y) in pts]
    back_vs = [bm.verts.new((x * scale_xy, depth * 0.5, y * scale_xy)) for (x, y) in pts]
    bm.faces.new(front_vs)
    bm.faces.new(list(reversed(back_vs)))
    n = len(pts)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((front_vs[i], front_vs[ni], back_vs[ni], back_vs[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_hero_crest(col, mats, origin_x=1.88, center_z=0.92):
    """Right hero: stepped heraldic crest, sculpted 3-feather wings, faceted jewel & finial."""
    objs = []

    rim_mesh = make_shield_mesh("CrestOuter", 0.76, 0.16)
    rim = bpy.data.objects.new("HeroCrest_OuterRim", rim_mesh)
    rim.location = (origin_x, 0.0, center_z)
    bpy.context.scene.collection.objects.link(rim)
    add_bevel(rim, width=0.028, segments=4)
    smooth_obj(rim)
    assign_mat(rim, mats["chest_trim"])
    objs.append(rim)

    plate_mesh = make_shield_mesh("CrestInner", 0.62, 0.19)
    plate = bpy.data.objects.new("HeroCrest_InnerPlate", plate_mesh)
    plate.location = (origin_x, -0.02, center_z)
    bpy.context.scene.collection.objects.link(plate)
    add_bevel(plate, width=0.024, segments=4)
    smooth_obj(plate)
    assign_mat(plate, mats["crest_plate"])
    objs.append(plate)

    # Center faceted emerald/diamond jewel + gold bezel ring
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.28, minor_radius=0.042, major_segments=28, minor_segments=12,
        location=(origin_x, -0.11, center_z + 0.03)
    )
    bezel = bpy.context.active_object
    bezel.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    smooth_obj(bezel)
    assign_mat(bezel, mats["chest_trim"])
    objs.append(bezel)

    gem = build_faceted_gem(
        "HeroCrest_Gem",
        (origin_x, -0.14, center_z + 0.03),
        (0.25, 0.25, 0.22),
        (math.pi * 0.5, 0.0, 0.0),
        mats["gem_main"],
    )
    objs.append(gem)

    # 3-tier symmetric sculpted wing feathers lying cleanly in X-Z plane behind outer rim (y=+0.15)
    feather_specs = [
        (0.24, 0.74, 0.17, 0.09, 14.0, mats["wing_light"]),
        (0.02, 0.80, 0.16, 0.08, 5.0, mats["chest_trim"]),
        (-0.20, 0.60, 0.14, 0.07, -4.0, mats["wing_light"]),
    ]
    for side in (-1, 1):
        for f_idx, (dz, length, root_h, tip_h, sweep_deg, mat) in enumerate(feather_specs):
            bm_w = bmesh.new()
            x0 = 0.0
            x1 = side * length
            d_y = 0.045
            ang = math.radians(sweep_deg)
            ca, sa = math.cos(ang), math.sin(ang)
            # Swept blade profile in X-Z, extruded in Y
            prof_2d = [
                (x0, root_h * 0.5),
                (x1 * 0.82, tip_h * 0.55),
                (x1, 0.0),
                (x1 * 0.82, -tip_h * 0.55),
                (x0, -root_h * 0.5),
            ]
            f_verts = []
            b_verts = []
            for px, pz in prof_2d:
                rx = px * ca - (side * pz) * sa
                rz = px * sa + (side * pz) * ca
                if side < 0:
                    rx = px * ca + pz * sa
                    rz = -px * sa + pz * ca
                else:
                    rx = px * ca - pz * sa
                    rz = px * sa + pz * ca
                f_verts.append(bm_w.verts.new((rx, -d_y, rz)))
                b_verts.append(bm_w.verts.new((rx, d_y, rz)))
            bm_w.faces.new(f_verts if side > 0 else list(reversed(f_verts)))
            bm_w.faces.new(list(reversed(b_verts)) if side > 0 else b_verts)
            n_p = len(prof_2d)
            for pi in range(n_p):
                pni = (pi + 1) % n_p
                bm_w.faces.new((f_verts[pi], f_verts[pni], b_verts[pni], b_verts[pi]))
            bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
            mesh_w = bpy.data.meshes.new(f"CrestWingMesh_{side}_{f_idx}")
            bm_w.to_mesh(mesh_w)
            bm_w.free()

            w = bpy.data.objects.new(f"CrestWing_{side}_{f_idx}", mesh_w)
            w.location = (origin_x + side * 0.36, 0.16, center_z + dz)
            bpy.context.scene.collection.objects.link(w)
            add_bevel(w, width=0.014, segments=3, angle_deg=35.0)
            smooth_obj(w)
            assign_mat(w, mat)
            objs.append(w)

    # Top forged crown finial
    for fx, fz, sc in ((0.0, 0.80, 0.16), (-0.22, 0.72, 0.11), (0.22, 0.72, 0.11)):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=sc * 0.7, radius2=0.015, depth=sc * 1.45, location=(origin_x + fx, 0.0, center_z + fz))
        spike = bpy.context.active_object
        spike.rotation_euler = (0.0, -fx * 0.65, 0.0)
        add_bevel(spike, width=0.012, segments=2)
        smooth_obj(spike)
        assign_mat(spike, mats["chest_trim"])
        objs.append(spike)

    link_to_col(objs, col)


def render_variant(style_key, blend_name, out_stem):
    clear_scene()
    engine = configure_render_engine(samples=48, width=960, height=540)
    build_studio_world_and_lights()
    mats = build_style_materials(style_key)

    col_blocks = make_collection(f"Style{style_key}_Blocks")
    col_chest = make_collection(f"Style{style_key}_Chest")
    col_crest = make_collection(f"Style{style_key}_Crest")

    build_block_stack(col_blocks, mats, origin_x=-1.92)
    build_hero_chest(col_chest, mats, origin_x=-0.04)
    build_hero_crest(col_crest, mats, origin_x=1.84, center_z=0.98)

    blend_path = os.path.join(ART_DIR, blend_name)
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    scene = bpy.context.scene
    png_path = os.path.join(OUT_DIR, f"{out_stem}.png")
    webp_path = os.path.join(OUT_DIR, f"{out_stem}.webp")

    t0 = time.time()
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = png_path
    bpy.ops.render.render(write_still=True)

    # Also save optimized WebP copy from rendered result
    try:
        scene.render.image_settings.file_format = "WEBP"
        scene.render.image_settings.quality = 90
        scene.render.filepath = webp_path
        bpy.data.images.load(png_path, check_existing=False).save_render(webp_path)
    except Exception:
        pass

    elapsed = round(time.time() - t0, 2)
    return {"style": style_key, "engine": engine, "png": png_path, "blend": blend_path, "seconds": elapsed}


def main():
    r_a = render_variant("A", "style_a_royal_gem.blend", "style-a-royal-gem")
    r_b = render_variant("B", "style_b_artisan_ceramic.blend", "style-b-artisan-ceramic")
    print("RENDER_DONE:", r_a, r_b)


if __name__ == "__main__":
    main()
