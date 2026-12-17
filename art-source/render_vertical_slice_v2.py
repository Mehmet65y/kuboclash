"""
KuboClash — Phase 3.2 Vertical Slice Renderer ("Royal Gem & Forged Gold", Blender 5.3.1)

Renders the approved Alternative A ("Royal Gem & Forged Gold") vertical slice:
  1. 1 Block Set: 7 Ortho Jewel Tiles (256x256 2x + 128x128 1x) + 7x1 Sprite Atlas + 4-block Hero Cluster
  2. 1 Special Block: powerup-bomb.webp (512x512 2x + 256x256 1x, transparent RGBA)
  3. 1 Hero Chest: sample-chest.webp (512x512 2x + 256x256 1x, transparent RGBA)
  4. 1 League Crest Pair: sample-league-crest.webp + crest-bronze.webp (512x512 2x + 256x256 1x, transparent RGBA)
  5. 1 Theme Background: classic-arena.webp (720x1280 2x + 360x640 thumb)

Saves reproducible sources:
  - art-source/v2_vertical_slice_royal_gem.blend
  - art-source/v2_theme_classic_arena.blend
"""

import math
import os
import time
import bpy
import bmesh
from mathutils import Euler, Vector

REPO = r"C:\Users\Furka\.gemini\antigravity\scratch\kuboclash-repo"
ART_DIR = os.path.join(REPO, "art-source")
OUT_3D = os.path.join(REPO, "public", "assets", "3d")
OUT_3D_1X = os.path.join(OUT_3D, "1x")
OUT_THEME = os.path.join(REPO, "public", "themes")
OUT_THEME_THUMB = os.path.join(OUT_THEME, "thumbs")

for d in (ART_DIR, OUT_3D, OUT_3D_1X, OUT_THEME, OUT_THEME_THUMB):
    os.makedirs(d, exist_ok=True)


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


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear(hex_str, scale=1.0):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0) * scale
    g = srgb_to_linear(int(h[2:4], 16) / 255.0) * scale
    b = srgb_to_linear(int(h[4:6], 16) / 255.0) * scale
    return (r, g, b)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for datablock in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.images):
        for item in list(datablock):
            if item.users == 0:
                datablock.remove(item)


def smooth_obj(obj):
    if obj.data and hasattr(obj.data, "polygons"):
        for poly in obj.data.polygons:
            poly.use_smooth = True


def add_bevel(obj, width=0.032, segments=4, angle_deg=28.0):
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


def set_collection_visibility(col, visible):
    col.hide_render = not visible
    col.hide_viewport = not visible


def configure_cycles_studio(samples=40, transparent=True, width=512, height=512, quality=88):
    scene = bpy.context.scene
    selected = scene.render.engine
    for candidate in ("CYCLES", "BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = candidate
            selected = candidate
            break
        except TypeError:
            continue

    if selected == "CYCLES":
        scene.cycles.samples = samples
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = 0.028
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 6
        scene.cycles.diffuse_bounces = 2
        scene.cycles.glossy_bounces = 3
        scene.cycles.transmission_bounces = 4
        scene.cycles.transparent_max_bounces = 6
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            prefs.refresh_devices()
            gpu_ok = False
            for ctype in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
                try:
                    prefs.compute_device_type = ctype
                    prefs.get_devices()
                    devs = [d for d in prefs.devices if d.type == ctype]
                    if devs:
                        for d in prefs.devices:
                            d.use = (d.type == ctype or d.type == "CPU")
                        scene.cycles.device = "GPU"
                        gpu_ok = True
                        break
                except Exception:
                    continue
            if not gpu_ok:
                scene.cycles.device = "CPU"
        except Exception:
            scene.cycles.device = "CPU"

    scene.render.film_transparent = transparent
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.image_settings.quality = quality

    for vt, lk in (
        ("AgX", "AgX - Medium High Contrast"),
        ("AgX", "None"),
        ("Filmic", "Medium High Contrast"),
        ("Standard", "None"),
    ):
        try:
            scene.view_settings.view_transform = vt
            scene.view_settings.look = lk
            scene.view_settings.exposure = 0.12 if vt == "AgX" else -0.1
            break
        except Exception:
            continue

    return selected


def build_studio_world(strength=0.92):
    scene = bpy.context.scene
    if not scene.world:
        scene.world = bpy.data.worlds.new("RoyalGemStudioWorld")
    world = scene.world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    bg = nt.nodes.new("ShaderNodeBackground")
    w_out = nt.nodes.new("ShaderNodeOutputWorld")

    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    cr.elements[0].position = 0.05
    cr.elements[0].color = (0.02, 0.05, 0.14, 1.0)
    cr.elements[1].position = 0.50
    cr.elements[1].color = (0.20, 0.34, 0.68, 1.0)
    band = cr.elements.new(0.70)
    band.color = (1.0, 0.96, 0.88, 1.0)
    zen = cr.elements.new(0.92)
    zen.color = (0.36, 0.62, 1.0, 1.0)

    inp(bg, "Strength").default_value = strength
    nt.links.new(out(tc, "Generated"), sep.inputs[0])
    nt.links.new(out(sep, "Z"), ramp.inputs[0])
    nt.links.new(out(ramp, "Color"), bg.inputs[0])
    nt.links.new(out(bg, "Background"), w_out.inputs[0])


def setup_135_rig(target=(0.0, 0.0, 0.4)):
    def add_area(name, loc, energy, size, color):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return l

    add_area("KeyLight_135", (-4.2, -4.0, 5.8), 520.0, 2.3, (1.0, 0.97, 0.90))
    add_area("FillLight_Sapphire", (4.4, -3.2, 2.2), 210.0, 3.6, (0.45, 0.74, 1.0))
    add_area("RimLight_Gold", (0.5, 4.0, 4.2), 440.0, 2.4, (1.0, 0.91, 0.70))


def make_sculpted_mat(
    name,
    base_rgb,
    crevice_rgb,
    roughness=0.14,
    metallic=0.0,
    coat=0.9,
    coat_rough=0.03,
    bump_scale=44.0,
    bump_strength=0.014,
    transmission=0.0,
    ior=1.55,
    em_strength=0.0,
    ao_dist=0.16,
):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    inp(ao, "Distance").default_value = ao_dist

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    inp(mix_col, "A", "RGBA").default_value = (*crevice_rgb, 1.0)
    inp(mix_col, "B", "RGBA").default_value = (*base_rgb, 1.0)

    ramp_ao = nt.nodes.new("ShaderNodeValToRGB")
    ramp_ao.color_ramp.elements[0].position = 0.24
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
        inp(noise, "Roughness").default_value = 0.60
        inp(bump, "Strength").default_value = bump_strength
        inp(bump, "Distance").default_value = 0.012
        nt.links.new(out(tc, "Object"), noise.inputs[0])
        nt.links.new(out(noise, "Fac"), inp(bump, "Height"))
        nt.links.new(out(bump, "Normal"), inp(bsdf, "Normal"))

    return mat


def save_resized_webp(src_path, dst_path, w, h, quality=86, rgba=True):
    scene = bpy.context.scene
    prev_fmt = scene.render.image_settings.file_format
    prev_cm = scene.render.image_settings.color_mode
    prev_q = scene.render.image_settings.quality

    img = bpy.data.images.load(src_path, check_existing=False)
    img.scale(w, h)
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA" if rgba else "RGB"
    scene.render.image_settings.quality = quality
    img.save_render(dst_path)
    bpy.data.images.remove(img)

    scene.render.image_settings.file_format = prev_fmt
    scene.render.image_settings.color_mode = prev_cm
    scene.render.image_settings.quality = prev_q


def stitch_horizontal_atlas(tile_paths, atlas_path, tile_size=256, quality=88):
    n = len(tile_paths)
    atlas_w = n * tile_size
    atlas_h = tile_size
    atlas = bpy.data.images.new("ClassicTileAtlasTemp", width=atlas_w, height=atlas_h, alpha=True)
    buf = [0.0] * (atlas_w * atlas_h * 4)

    for idx, p in enumerate(tile_paths):
        img = bpy.data.images.load(p, check_existing=False)
        if img.size[0] != tile_size or img.size[1] != tile_size:
            img.scale(tile_size, tile_size)
        src_px = list(img.pixels)
        x_off = idx * tile_size
        row_stride_src = tile_size * 4
        row_stride_dst = atlas_w * 4
        for y in range(tile_size):
            src_start = y * row_stride_src
            dst_start = y * row_stride_dst + x_off * 4
            buf[dst_start : dst_start + row_stride_src] = src_px[src_start : src_start + row_stride_src]
        bpy.data.images.remove(img)

    atlas.pixels.foreach_set(buf)
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = quality
    atlas.save_render(atlas_path)
    bpy.data.images.remove(atlas)


def build_shared_palette_mats():
    gold = make_sculpted_mat(
        "RG_ForgedGold", (0.98, 0.72, 0.12), (0.38, 0.20, 0.02),
        roughness=0.16, metallic=0.98, coat=0.45, coat_rough=0.04, bump_strength=0.015,
    )
    bronze = make_sculpted_mat(
        "RG_BurnishedBronze", (0.80, 0.44, 0.20), (0.28, 0.12, 0.04),
        roughness=0.22, metallic=0.92, coat=0.35, coat_rough=0.08, bump_strength=0.022,
    )
    platinum = make_sculpted_mat(
        "RG_Platinum", (0.86, 0.91, 0.98), (0.28, 0.36, 0.54),
        roughness=0.14, metallic=0.96, coat=0.5, bump_strength=0.012,
    )
    emblem_gold = make_sculpted_mat(
        "RG_EmblemGoldIvory", (0.98, 0.90, 0.54), (0.44, 0.30, 0.08),
        roughness=0.18, metallic=0.72, coat=0.65, coat_rough=0.04, em_strength=0.05, bump_strength=0.0,
    )
    collar_dark = make_sculpted_mat(
        "RG_CollarSapphire", (0.04, 0.09, 0.24), (0.015, 0.035, 0.11),
        roughness=0.20, metallic=0.45, coat=0.6, coat_rough=0.05, bump_strength=0.01,
    )
    diamond = make_sculpted_mat(
        "RG_RadiantDiamond", (0.06, 0.84, 1.0), (0.01, 0.28, 0.56),
        roughness=0.02, coat=1.0, coat_rough=0.01, transmission=0.42, ior=2.15, em_strength=0.22, bump_strength=0.0,
    )
    ruby = make_sculpted_mat(
        "RG_RubyGem", (0.92, 0.04, 0.18), (0.28, 0.01, 0.05),
        roughness=0.03, coat=1.0, coat_rough=0.01, transmission=0.35, ior=1.95, em_strength=0.26, bump_strength=0.0,
    )
    topaz = make_sculpted_mat(
        "RG_AmberTopaz", (0.98, 0.58, 0.06), (0.34, 0.14, 0.01),
        roughness=0.04, coat=1.0, coat_rough=0.02, transmission=0.32, ior=1.85, em_strength=0.18, bump_strength=0.0,
    )
    sapphire_enamel = make_sculpted_mat(
        "RG_SapphireEnamel", (0.04, 0.18, 0.64), (0.01, 0.05, 0.22),
        roughness=0.12, coat=0.95, coat_rough=0.04, bump_strength=0.015,
    )
    crimson_enamel = make_sculpted_mat(
        "RG_CrimsonEnamel", (0.64, 0.03, 0.14), (0.18, 0.01, 0.04),
        roughness=0.12, coat=0.95, coat_rough=0.03, bump_strength=0.012,
    )
    obsidian_steel = make_sculpted_mat(
        "RG_ObsidianSteel", (0.06, 0.10, 0.22), (0.015, 0.03, 0.09),
        roughness=0.15, metallic=0.74, coat=0.85, coat_rough=0.03, bump_strength=0.018,
    )
    coin_gold = make_sculpted_mat(
        "RG_CoinGold", (1.0, 0.78, 0.16), (0.46, 0.26, 0.03),
        roughness=0.14, metallic=0.98, coat=0.35, bump_strength=0.01,
    )
    glow_treasure = make_sculpted_mat(
        "RG_GlowTreasure", (1.0, 0.74, 0.18), (0.85, 0.42, 0.04),
        roughness=0.3, em_strength=3.0, bump_strength=0.0,
    )
    return {
        "gold": gold,
        "bronze": bronze,
        "platinum": platinum,
        "emblem": emblem_gold,
        "collar": collar_dark,
        "diamond": diamond,
        "ruby": ruby,
        "topaz": topaz,
        "sapphire_enamel": sapphire_enamel,
        "crimson_enamel": crimson_enamel,
        "obsidian_steel": obsidian_steel,
        "coin": coin_gold,
        "glow": glow_treasure,
    }


def make_jewel_tile_mat(color_id, surface_hex, shadow_hex):
    base = hex_to_linear(surface_hex, scale=0.60)
    crev = hex_to_linear(shadow_hex, scale=0.28)
    return make_sculpted_mat(
        f"RG_Tile_{color_id}",
        base,
        crev,
        roughness=0.075,
        metallic=0.02,
        coat=1.0,
        coat_rough=0.022,
        bump_scale=52.0,
        bump_strength=0.008,
        em_strength=0.025,
        ao_dist=0.18,
    )


def build_emblem_obj(name, kind, center_loc, scale_xy=1.0, depth=0.032, mat=None):
    objs = []
    cx, cy, cz = center_loc
    if kind == "dot":
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.185 * scale_xy, depth=depth, location=(cx, cy, cz))
        o = bpy.context.active_object
        objs.append(o)
    elif kind == "diamond":
        # primitive_cylinder_add(vertices=4) naturally places vertices at 45 deg (axis-aligned square).
        #Wait: at 0 deg its vertices are at 45,135,225,315 -> flat edges along X/Y!Wait: at pi/4 its vertices are along axes? Let's verify: cos(0)=1, cos(pi/2)=0 -> vertices ARE on X/Y axes ONLY if phase=0; check diamond rotation:
        bm_d = bmesh.new()
        r_d = 0.24 * scale_xy
        top_vs = [
            bm_d.verts.new((0.0, r_d, depth * 0.5)),
            bm_d.verts.new((r_d, 0.0, depth * 0.5)),
            bm_d.verts.new((0.0, -r_d, depth * 0.5)),
            bm_d.verts.new((-r_d, 0.0, depth * 0.5)),
        ]
        bot_vs = [bm_d.verts.new((v.co.x, v.co.y, -depth * 0.5)) for v in top_vs]
        bm_d.faces.new(top_vs)
        bm_d.faces.new(list(reversed(bot_vs)))
        for idx_d in range(4):
            ni_d = (idx_d + 1) % 4
            bm_d.faces.new((top_vs[idx_d], top_vs[ni_d], bot_vs[ni_d], bot_vs[idx_d]))
        bmesh.ops.recalc_face_normals(bm_d, faces=bm_d.faces)
        mesh_d = bpy.data.meshes.new(name + "_DiaMesh")
        bm_d.to_mesh(mesh_d)
        bm_d.free()
        o = bpy.data.objects.new(name + "_Dia", mesh_d)
        o.location = (cx, cy, cz)
        bpy.context.scene.collection.objects.link(o)
        objs.append(o)
    elif kind == "bar":
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, cz))
        o = bpy.context.active_object
        o.scale = (0.42 * scale_xy, 0.13 * scale_xy, depth)
        bpy.ops.object.transform_apply(scale=True)
        objs.append(o)
    elif kind == "ring":
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.175 * scale_xy, minor_radius=0.042 * scale_xy,
            major_segments=32, minor_segments=12, location=(cx, cy, cz)
        )
        o = bpy.context.active_object
        o.scale = (1.0, 1.0, 0.55)
        objs.append(o)
    elif kind == "cross":
        for rot in (0.0, math.pi * 0.5):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, cz))
            o = bpy.context.active_object
            o.scale = (0.40 * scale_xy, 0.115 * scale_xy, depth)
            o.rotation_euler = (0.0, 0.0, rot)
            bpy.ops.object.transform_apply(scale=True)
            objs.append(o)
    elif kind == "chevron":
        # Two angled arms forming a crisp upward chevron badge
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx + side * 0.105 * scale_xy, cy, cz))
            o = bpy.context.active_object
            o.scale = (0.25 * scale_xy, 0.10 * scale_xy, depth)
            o.rotation_euler = (0.0, 0.0, -side * 0.62)
            bpy.ops.object.transform_apply(scale=True)
            objs.append(o)
    else:  # twin
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx + side * 0.115 * scale_xy, cy, cz))
            o = bpy.context.active_object
            o.scale = (0.105 * scale_xy, 0.36 * scale_xy, depth)
            bpy.ops.object.transform_apply(scale=True)
            objs.append(o)

    for idx, o in enumerate(objs):
        o.name = f"{name}_{idx}"
        add_bevel(o, width=0.010, segments=2)
        smooth_obj(o)
        if mat:
            assign_mat(o, mat)
    return objs


def build_ortho_tile_geometry(col, mat_tile, shared_mats, emblem_kind):
    objs = []
    # Dark sapphire-gold outer collar bezel (keeps adjacent tiles crisply separated on 8x8)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    collar = bpy.context.active_object
    collar.name = "Tile_Collar"
    collar.scale = (1.92, 1.92, 0.24)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(collar, width=0.14, segments=4, angle_deg=25.0)
    smooth_obj(collar)
    assign_mat(collar, shared_mats["collar"])
    objs.append(collar)

    # Hairline forged-gold inner fillet frame
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.05))
    fillet = bpy.context.active_object
    fillet.name = "Tile_GoldFillet"
    fillet.scale = (1.82, 1.82, 0.22)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(fillet, width=0.13, segments=4, angle_deg=25.0)
    smooth_obj(fillet)
    assign_mat(fillet, shared_mats["gold"])
    objs.append(fillet)

    # Main Royal Gem faceted jewel body
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.14))
    body = bpy.context.active_object
    body.name = "Tile_JewelBody"
    body.scale = (1.74, 1.74, 0.28)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(body, width=0.14, segments=5, angle_deg=24.0)
    smooth_obj(body)
    assign_mat(body, mat_tile)
    objs.append(body)

    # Raised central chamfered gem table plateau
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.24))
    plateau = bpy.context.active_object
    plateau.name = "Tile_JewelPlateau"
    plateau.scale = (1.18, 1.18, 0.16)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(plateau, width=0.10, segments=4, angle_deg=24.0)
    smooth_obj(plateau)
    assign_mat(plateau, mat_tile)
    objs.append(plateau)

    # Crisp inlaid metallic gold/ivory micro-emblem
    emb_objs = build_emblem_obj(
        "Tile_Emblem", emblem_kind, (0.0, 0.0, 0.328), scale_xy=1.0, depth=0.028, mat=shared_mats["emblem"]
    )
    objs.extend(emb_objs)
    link_to_col(objs, col)


def build_block_cluster(col, tile_mats, shared_mats):
    specs = [
        ("Cluster_Sky", (-0.52, 0.30, 0.42), 0.24, tile_mats["sky"], "dot"),
        ("Cluster_Rose", (0.50, 0.24, 0.42), -0.18, tile_mats["rose"], "diamond"),
        ("Cluster_Emerald", (-0.08, -0.44, 0.42), 0.12, tile_mats["emerald"], "ring"),
        ("Cluster_Violet", (-0.02, 0.12, 1.24), -0.30, tile_mats["violet"], "cross"),
    ]
    objs = []
    for name, loc, rot_z, mat, emb_kind in specs:
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=0.84)
        all_faces = list(bm.faces)
        bmesh.ops.inset_individual(bm, faces=all_faces, thickness=0.075, depth=-0.022)
        inner = [f for f in bm.faces if 0.28 < f.calc_area() < 0.50]
        if inner:
            bmesh.ops.inset_individual(bm, faces=inner, thickness=0.032, depth=0.016)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(name + "Mesh")
        bm.to_mesh(mesh)
        bm.free()

        blk = bpy.data.objects.new(name, mesh)
        blk.location = loc
        blk.rotation_euler = (0.0, 0.0, rot_z)
        bpy.context.scene.collection.objects.link(blk)
        add_bevel(blk, width=0.048, segments=4, angle_deg=22.0)
        smooth_obj(blk)
        assign_mat(blk, mat)
        objs.append(blk)

        emb_objs = build_emblem_obj(
            f"{name}_Emb", emb_kind, (loc[0], loc[1], loc[2] + 0.422),
            scale_xy=0.72, depth=0.032, mat=shared_mats["emblem"],
        )
        for eo in emb_objs:
            eo.rotation_euler.z += rot_z
        objs.extend(emb_objs)

    link_to_col(objs, col)


def build_faceted_gem(name, location, scale, rot_euler, mat):
    bm = bmesh.new()
    segs = 8
    r_out, r_tab = 1.0, 0.56
    z_tab, z_gird, z_cul = 0.34, 0.06, -0.58
    t_vs = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_tab, math.sin(2 * math.pi * i / segs) * r_tab, z_tab)) for i in range(segs)]
    g_vs = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_out, math.sin(2 * math.pi * i / segs) * r_out, z_gird)) for i in range(segs)]
    b_vs = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r_out, math.sin(2 * math.pi * i / segs) * r_out, -z_gird)) for i in range(segs)]
    cul = bm.verts.new((0.0, 0.0, z_cul))
    bm.faces.new(t_vs)
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((g_vs[i], g_vs[ni], t_vs[ni], t_vs[i]))
        bm.faces.new((b_vs[i], b_vs[ni], g_vs[ni], g_vs[i]))
        bm.faces.new((cul, b_vs[ni], b_vs[i]))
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


def build_royal_bomb(col, shared_mats):
    objs = []
    # Main obsidian-steel bomb sphere
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=22, radius=0.82, location=(0.0, 0.0, 0.84))
    sphere = bpy.context.active_object
    sphere.name = "Bomb_Sphere"
    smooth_obj(sphere)
    assign_mat(sphere, shared_mats["obsidian_steel"])
    objs.append(sphere)

    # Forged gold equatorial armor belt + 6 rivets
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.82, minor_radius=0.055, major_segments=40, minor_segments=14, location=(0.0, 0.0, 0.84)
    )
    belt = bpy.context.active_object
    belt.name = "Bomb_GoldBelt"
    smooth_obj(belt)
    assign_mat(belt, shared_mats["gold"])
    objs.append(belt)

    for i, deg in enumerate((25.0, 68.0, 112.0, 155.0, 212.0, 328.0)):
        ang = math.radians(deg)
        rx, ry = math.cos(ang) * 0.87, math.sin(ang) * 0.87
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.048, location=(rx, ry, 0.84))
        riv = bpy.context.active_object
        riv.name = f"Bomb_Rivet_{i}"
        smooth_obj(riv)
        assign_mat(riv, shared_mats["gold"])
        objs.append(riv)

    # Stepped forged gold collar neck at crown
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.31, depth=0.18, location=(0.0, 0.0, 1.62))
    neck = bpy.context.active_object
    neck.name = "Bomb_Collar"
    add_bevel(neck, width=0.025, segments=3)
    smooth_obj(neck)
    assign_mat(neck, shared_mats["gold"])
    objs.append(neck)

    # Curved braided fuse + bright golden ember star spark
    bpy.ops.curve.primitive_bezier_curve_add(location=(0.0, 0.0, 1.66))
    fuse = bpy.context.active_object
    fuse.name = "Bomb_Fuse"
    sp = fuse.data.splines[0]
    sp.bezier_points[0].co = (0.0, 0.0, 0.0)
    sp.bezier_points[0].handle_right = (0.04, -0.02, 0.24)
    sp.bezier_points[1].co = (0.34, -0.10, 0.44)
    sp.bezier_points[1].handle_left = (0.18, -0.06, 0.48)
    fuse.data.bevel_depth = 0.048
    fuse.data.bevel_resolution = 6
    fuse_mat = make_sculpted_mat("RG_FuseRope", (0.76, 0.62, 0.42), (0.32, 0.22, 0.10), roughness=0.72, coat=0.0, bump_strength=0.05)
    assign_mat(fuse, fuse_mat)
    objs.append(fuse)

    spark_mat = make_sculpted_mat("RG_SparkEmber", (1.0, 0.80, 0.18), (1.0, 0.38, 0.04), roughness=0.2, em_strength=5.0, bump_strength=0.0)
    spark_tip = Vector((0.36, -0.11, 2.11))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.13, location=spark_tip)
    core = bpy.context.active_object
    core.name = "Bomb_SparkCore"
    assign_mat(core, spark_mat)
    objs.append(core)

    for s_idx in range(7):
        ang = s_idx * (2 * math.pi / 7.0)
        dx, dy, dz = math.cos(ang) * 0.18, math.sin(ang) * 0.06, math.sin(ang) * 0.18
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.048, radius2=0.005, depth=0.28, location=spark_tip + Vector((dx, dy, dz)))
        ray = bpy.context.active_object
        ray.name = f"Bomb_SparkRay_{s_idx}"
        ray.rotation_euler = Vector((dx, dy, dz)).to_track_quat("Z", "Y").to_euler()
        assign_mat(ray, spark_mat)
        objs.append(ray)

    # Front gold medallion bezel + glowing faceted ruby gem
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.28, minor_radius=0.052, major_segments=32, minor_segments=12,
        location=(0.0, -0.78, 0.86)
    )
    med = bpy.context.active_object
    med.name = "Bomb_RubyBezel"
    med.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    smooth_obj(med)
    assign_mat(med, shared_mats["gold"])
    objs.append(med)

    ruby_gem = build_faceted_gem(
        "Bomb_RubyCore",
        (0.0, -0.82, 0.86),
        (0.24, 0.24, 0.22),
        (math.pi * 0.5, 0.0, 0.0),
        shared_mats["ruby"],
    )
    objs.append(ruby_gem)
    link_to_col(objs, col)


def build_half_barrel_part(name, origin, length_x, radius, mat, bevel_w):
    """Creates a clean symmetric half-barrel shell in bmesh with origin at the back hinge."""
    bm = bmesh.new()
    arc_segs = 18
    half_x = length_x * 0.5
    # Barrel center relative to back hinge (origin) is at y = -radius, z = 0
    ring_l, ring_r = [], []
    for i in range(arc_segs + 1):
        theta = math.pi * (i / arc_segs)
        py = -radius + math.cos(theta) * radius
        pz = math.sin(theta) * radius
        ring_l.append(bm.verts.new((-half_x, py, pz)))
        ring_r.append(bm.verts.new((half_x, py, pz)))

    for i in range(arc_segs):
        bm.faces.new((ring_l[i], ring_l[i + 1], ring_r[i + 1], ring_r[i]))
    bm.faces.new(list(reversed(ring_l)))
    bm.faces.new(ring_r)
    bm.faces.new([ring_l[0], ring_r[0], ring_r[-1], ring_l[-1]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = origin
    bpy.context.scene.collection.objects.link(obj)
    add_bevel(obj, width=bevel_w, segments=3, angle_deg=30.0)
    smooth_obj(obj)
    assign_mat(obj, mat)
    return obj


def build_royal_chest(col, shared_mats):
    objs = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.44))
    box = bpy.context.active_object
    box.name = "Chest_Box"
    box.scale = (1.36, 0.92, 0.70)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(box, width=0.032, segments=4)
    smooth_obj(box)
    assign_mat(box, shared_mats["sapphire_enamel"])
    objs.append(box)

    for fx in (-0.54, 0.54):
        for fy in (-0.34, 0.34):
            bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.105, depth=0.10, location=(fx, fy, 0.05))
            foot = bpy.context.active_object
            add_bevel(foot, width=0.015, segments=2)
            smooth_obj(foot)
            assign_mat(foot, shared_mats["gold"])
            objs.append(foot)

    for sx in (-0.43, 0.43):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, 0.0, 0.45))
        strap = bpy.context.active_object
        strap.scale = (0.145, 0.97, 0.72)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(strap, width=0.018, segments=3)
        smooth_obj(strap)
        assign_mat(strap, shared_mats["gold"])
        objs.append(strap)
        for rz in (0.22, 0.58):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.034, location=(sx, -0.49, rz))
            riv = bpy.context.active_object
            riv.scale = (1.0, 0.55, 1.0)
            smooth_obj(riv)
            assign_mat(riv, shared_mats["gold"])
            objs.append(riv)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.79))
    rim = bpy.context.active_object
    rim.scale = (1.42, 0.98, 0.085)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(rim, width=0.02, segments=3)
    smooth_obj(rim)
    assign_mat(rim, shared_mats["gold"])
    objs.append(rim)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.05, 0.83))
    glow = bpy.context.active_object
    glow.scale = (1.14, 0.68, 0.035)
    assign_mat(glow, shared_mats["glow"])
    objs.append(glow)

    coins = [
        (-0.36, -0.14, 0.91, 0.35, 0.25), (-0.17, -0.08, 0.98, -0.2, 0.42),
        (0.03, -0.16, 1.03, 0.28, -0.3), (0.23, -0.09, 0.97, -0.35, 0.25),
        (0.39, -0.16, 0.90, 0.18, -0.22), (-0.06, -0.25, 0.92, 0.52, 0.14),
        (0.16, -0.26, 0.91, -0.32, -0.38), (-0.28, -0.25, 0.89, 0.42, -0.15),
        (0.32, -0.24, 0.89, -0.25, 0.32), (0.0, -0.04, 1.06, 0.12, 0.18),
    ]
    for idx, (cx, cy, cz, rx, ry) in enumerate(coins):
        bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.145, depth=0.044, location=(cx, cy, cz))
        c = bpy.context.active_object
        c.rotation_euler = (rx + 0.55, ry, idx * 0.55)
        add_bevel(c, width=0.009, segments=2)
        smooth_obj(c)
        assign_mat(c, shared_mats["coin"])
        objs.append(c)

    # Centered hinged barrel lid + twin straps opening cleanly backward around y=+0.46, z=0.82
    tilt_rad = math.radians(-58.0)
    for part_name, px, length_x, rad, mat, bev in (
        ("Chest_Lid", 0.0, 1.36, 0.46, shared_mats["sapphire_enamel"], 0.028),
        ("Chest_LidBand_L", -0.43, 0.145, 0.485, shared_mats["gold"], 0.014),
        ("Chest_LidBand_R", 0.43, 0.145, 0.485, shared_mats["gold"], 0.014),
    ):
        part = build_half_barrel_part(part_name, (px, 0.46, 0.82), length_x, rad, mat, bev)
        part.rotation_euler = (tilt_rad, 0.0, 0.0)
        objs.append(part)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.50, 0.72))
    lock = bpy.context.active_object
    lock.scale = (0.29, 0.095, 0.31)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(lock, width=0.022, segments=3)
    smooth_obj(lock)
    assign_mat(lock, shared_mats["gold"])
    objs.append(lock)

    lock_gem = build_faceted_gem(
        "Chest_LockGem", (0.0, -0.555, 0.72), (0.115, 0.115, 0.12), (math.pi * 0.5, 0.0, 0.0), shared_mats["diamond"]
    )
    objs.append(lock_gem)
    link_to_col(objs, col)


def make_shield_mesh(name, scale_xy, depth):
    bm = bmesh.new()
    pts = [
        (0.0, 0.88), (0.58, 0.74), (0.72, 0.58), (0.64, -0.08), (0.42, -0.54),
        (0.0, -0.92), (-0.42, -0.54), (-0.64, -0.08), (-0.72, 0.58), (-0.58, 0.74),
    ]
    f_vs = [bm.verts.new((x * scale_xy, -depth * 0.5, y * scale_xy)) for (x, y) in pts]
    b_vs = [bm.verts.new((x * scale_xy, depth * 0.5, y * scale_xy)) for (x, y) in pts]
    bm.faces.new(f_vs)
    bm.faces.new(list(reversed(b_vs)))
    n = len(pts)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((f_vs[i], f_vs[ni], b_vs[ni], b_vs[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_royal_crest(col, rim_mat, plate_mat, gem_mat, wing_primary, wing_accent, center_z=0.95):
    objs = []
    rim = bpy.data.objects.new("Crest_OuterRim", make_shield_mesh("CrestOuter", 0.78, 0.16))
    rim.location = (0.0, 0.0, center_z)
    bpy.context.scene.collection.objects.link(rim)
    add_bevel(rim, width=0.028, segments=4)
    smooth_obj(rim)
    assign_mat(rim, rim_mat)
    objs.append(rim)

    plate = bpy.data.objects.new("Crest_InnerPlate", make_shield_mesh("CrestInner", 0.63, 0.19))
    plate.location = (0.0, -0.02, center_z)
    bpy.context.scene.collection.objects.link(plate)
    add_bevel(plate, width=0.024, segments=4)
    smooth_obj(plate)
    assign_mat(plate, plate_mat)
    objs.append(plate)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.29, minor_radius=0.044, major_segments=30, minor_segments=12,
        location=(0.0, -0.115, center_z + 0.03)
    )
    bezel = bpy.context.active_object
    bezel.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    smooth_obj(bezel)
    assign_mat(bezel, rim_mat)
    objs.append(bezel)

    gem = build_faceted_gem(
        "Crest_CenterGem", (0.0, -0.145, center_z + 0.03), (0.26, 0.26, 0.22), (math.pi * 0.5, 0.0, 0.0), gem_mat
    )
    objs.append(gem)

    feather_specs = [
        (0.24, 0.76, 0.17, 0.09, 14.0, wing_primary),
        (0.02, 0.82, 0.16, 0.08, 5.0, wing_accent),
        (-0.20, 0.62, 0.14, 0.07, -4.0, wing_primary),
    ]
    for side in (-1, 1):
        for f_idx, (dz, length, root_h, tip_h, sweep_deg, mat) in enumerate(feather_specs):
            bm_w = bmesh.new()
            x1 = side * length
            d_y = 0.045
            ang = math.radians(sweep_deg)
            ca, sa = math.cos(ang), math.sin(ang)
            prof_2d = [
                (0.0, root_h * 0.5), (x1 * 0.82, tip_h * 0.55), (x1, 0.0),
                (x1 * 0.82, -tip_h * 0.55), (0.0, -root_h * 0.5),
            ]
            f_vs, b_vs = [], []
            for px, pz in prof_2d:
                if side < 0:
                    rx = px * ca + pz * sa
                    rz = -px * sa + pz * ca
                else:
                    rx = px * ca - pz * sa
                    rz = px * sa + pz * ca
                f_vs.append(bm_w.verts.new((rx, -d_y, rz)))
                b_vs.append(bm_w.verts.new((rx, d_y, rz)))
            bm_w.faces.new(f_vs if side > 0 else list(reversed(f_vs)))
            bm_w.faces.new(list(reversed(b_vs)) if side > 0 else b_vs)
            n_p = len(prof_2d)
            for pi in range(n_p):
                pni = (pi + 1) % n_p
                bm_w.faces.new((f_vs[pi], f_vs[pni], b_vs[pni], b_vs[pi]))
            bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
            mesh_w = bpy.data.meshes.new(f"CrestWingMesh_{side}_{f_idx}")
            bm_w.to_mesh(mesh_w)
            bm_w.free()
            w = bpy.data.objects.new(f"CrestWing_{side}_{f_idx}", mesh_w)
            w.location = (side * 0.36, 0.16, center_z + dz)
            bpy.context.scene.collection.objects.link(w)
            add_bevel(w, width=0.014, segments=3, angle_deg=35.0)
            smooth_obj(w)
            assign_mat(w, mat)
            objs.append(w)

    for fx, fz, sc in ((0.0, 0.82, 0.16), (-0.23, 0.74, 0.115), (0.23, 0.74, 0.115)):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=sc * 0.7, radius2=0.015, depth=sc * 1.45, location=(fx, 0.0, center_z + fz))
        spike = bpy.context.active_object
        spike.rotation_euler = (0.0, -fx * 0.65, 0.0)
        add_bevel(spike, width=0.012, segments=2)
        smooth_obj(spike)
        assign_mat(spike, rim_mat)
        objs.append(spike)

    link_to_col(objs, col)


def render_vertical_slice_assets():
    clear_scene()
    configure_cycles_studio(samples=36, transparent=True, width=256, height=256, quality=88)
    build_studio_world(strength=0.95)
    setup_135_rig(target=(0.0, 0.0, 0.5))

    shared_mats = build_shared_palette_mats()
    palette_specs = [
        ("sky", "#38bdf8", "#0369a1", "dot"),
        ("rose", "#fb7185", "#be123c", "diamond"),
        ("amber", "#fbbf24", "#b45309", "bar"),
        ("emerald", "#34d399", "#047857", "ring"),
        ("violet", "#a78bfa", "#6d28d9", "cross"),
        ("orange", "#fb923c", "#c2410c", "chevron"),
        ("teal", "#2dd4bf", "#0f766e", "twin"),
    ]
    tile_mats = {cid: make_jewel_tile_mat(cid, surf, shad) for (cid, surf, shad, _) in palette_specs}

    # Cameras: Ortho (tiles) & Hero (512x512 sprites)
    bpy.ops.object.camera_add(location=(0.0, 0.0, 3.5))
    cam_ortho = bpy.context.active_object
    cam_ortho.name = "OrthoTileCamera"
    cam_ortho.data.type = "ORTHO"
    cam_ortho.data.ortho_scale = 2.04
    cam_ortho.rotation_euler = (0.0, 0.0, 0.0)

    bpy.ops.object.camera_add(location=(0.0, -4.6, 1.85))
    cam_hero = bpy.context.active_object
    cam_hero.name = "HeroSpriteCamera"
    cam_hero.data.lens = 54.0
    cam_hero.rotation_euler = (Vector((0.0, 0.0, 0.90)) - cam_hero.location).to_track_quat("-Z", "Y").to_euler()

    # Build isolated collections
    col_tiles = {}
    for cid, _, _, emb in palette_specs:
        c = make_collection(f"Tile_{cid}")
        build_ortho_tile_geometry(c, tile_mats[cid], shared_mats, emb)
        set_collection_visibility(c, False)
        col_tiles[cid] = c

    col_cluster = make_collection("Hero_BlockSet")
    build_block_cluster(col_cluster, tile_mats, shared_mats)
    set_collection_visibility(col_cluster, False)

    col_bomb = make_collection("Hero_Bomb")
    build_royal_bomb(col_bomb, shared_mats)
    set_collection_visibility(col_bomb, False)

    col_chest = make_collection("Hero_Chest")
    build_royal_chest(col_chest, shared_mats)
    set_collection_visibility(col_chest, False)

    col_crest_royal = make_collection("Hero_CrestRoyal")
    build_royal_crest(
        col_crest_royal,
        rim_mat=shared_mats["gold"],
        plate_mat=shared_mats["crimson_enamel"],
        gem_mat=shared_mats["diamond"],
        wing_primary=shared_mats["platinum"],
        wing_accent=shared_mats["gold"],
        center_z=0.95,
    )
    set_collection_visibility(col_crest_royal, False)

    col_crest_bronze = make_collection("Hero_CrestBronze")
    build_royal_crest(
        col_crest_bronze,
        rim_mat=shared_mats["bronze"],
        plate_mat=shared_mats["sapphire_enamel"],
        gem_mat=shared_mats["topaz"],
        wing_primary=shared_mats["emblem"],
        wing_accent=shared_mats["bronze"],
        center_z=0.95,
    )
    set_collection_visibility(col_crest_bronze, False)

    # Save reproducible .blend source
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART_DIR, "v2_vertical_slice_royal_gem.blend"))

    scene = bpy.context.scene

    # 1) Render 7 Ortho Tiles (256x256 2x + 128x128 1x) + Stitch 7x1 Atlas
    scene.camera = cam_ortho
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256
    scene.cycles.samples = 32
    tile_2x_paths = []
    tile_1x_paths = []
    for cid, _, _, _ in palette_specs:
        c = col_tiles[cid]
        set_collection_visibility(c, True)
        p2 = os.path.join(OUT_3D, f"block-tile-{cid}.webp")
        p1 = os.path.join(OUT_3D_1X, f"block-tile-{cid}.webp")
        scene.render.filepath = p2
        bpy.ops.render.render(write_still=True)
        save_resized_webp(p2, p1, 128, 128, quality=84, rgba=True)
        tile_2x_paths.append(p2)
        tile_1x_paths.append(p1)
        set_collection_visibility(c, False)

    stitch_horizontal_atlas(tile_2x_paths, os.path.join(OUT_3D, "block-tiles-classic-atlas.webp"), tile_size=256, quality=88)
    stitch_horizontal_atlas(tile_1x_paths, os.path.join(OUT_3D_1X, "block-tiles-classic-atlas.webp"), tile_size=128, quality=85)

    # 2) Render 512x512 Hero Vertical Slice Sprites (+ 256x256 1x)
    scene.camera = cam_hero
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.cycles.samples = 40

    hero_specs = [
        (col_cluster, "sample-block-set.webp", (0.0, -4.4, 1.80), (0.0, 0.0, 0.78)),
        (col_bomb, "powerup-bomb.webp", (0.0, -4.45, 1.92), (0.06, 0.0, 1.18)),
        (col_chest, "sample-chest.webp", (0.0, -4.4, 1.95), (0.0, 0.0, 0.80)),
        (col_crest_royal, "sample-league-crest.webp", (0.0, -4.4, 1.45), (0.0, 0.0, 0.96)),
        (col_crest_bronze, "crest-bronze.webp", (0.0, -4.4, 1.45), (0.0, 0.0, 0.96)),
    ]
    for col, fname, cam_loc, cam_tgt in hero_specs:
        cam_hero.location = cam_loc
        cam_hero.rotation_euler = (Vector(cam_tgt) - cam_hero.location).to_track_quat("-Z", "Y").to_euler()
        set_collection_visibility(col, True)
        p2 = os.path.join(OUT_3D, fname)
        p1 = os.path.join(OUT_3D_1X, fname)
        scene.render.filepath = p2
        bpy.ops.render.render(write_still=True)
        save_resized_webp(p2, p1, 256, 256, quality=84, rgba=True)
        set_collection_visibility(col, False)


def build_arch_segment(name, location, rot_z, width, height, depth, pier_mat, trim_mat):
    """Creates an ornate carved stone arch bay (left/right piers + semicircular vault + gold keystone)."""
    objs = []
    half_w = width * 0.5
    arch_r = width * 0.34
    pier_w = (width - arch_r * 2.0) * 0.5
    spring_z = height - arch_r - 0.35

    for side in (-1, 1):
        px = side * (arch_r + pier_w * 0.5)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, 0.0, spring_z * 0.5))
        p = bpy.context.active_object
        p.scale = (pier_w, depth, spring_z)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(p, width=0.03, segments=2)
        assign_mat(p, pier_mat)
        objs.append(p)

    # Curved voussoir arch ring (9 carved stones)
    segs = 9
    for i in range(segs):
        a = math.pi * ((i + 0.5) / segs)
        ax = -math.cos(a) * (arch_r + 0.14)
        az = spring_z + math.sin(a) * (arch_r + 0.14)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ax, 0.0, az))
        vous = bpy.context.active_object
        is_key = (i == segs // 2)
        vous.scale = (0.34 if is_key else 0.28, depth * (1.08 if is_key else 1.0), 0.34 if is_key else 0.28)
        vous.rotation_euler = (0.0, a - math.pi * 0.5, 0.0)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(vous, width=0.02, segments=2)
        assign_mat(vous, trim_mat if is_key else pier_mat)
        objs.append(vous)

    # Upper cornice cap
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, height))
    cap = bpy.context.active_object
    cap.scale = (width + 0.08, depth + 0.14, 0.22)
    bpy.ops.object.transform_apply(scale=True)
    add_bevel(cap, width=0.025, segments=2)
    assign_mat(cap, trim_mat)
    objs.append(cap)

    parent = bpy.data.objects.new(name, None)
    parent.location = location
    parent.rotation_euler = (0.0, 0.0, rot_z)
    bpy.context.scene.collection.objects.link(parent)
    for o in objs:
        o.parent = parent
    return objs


def render_classic_arena_theme():
    """Original Blender 3D Royal Gem Colosseum (720x1280 2x + 360x640 thumb)."""
    clear_scene()
    configure_cycles_studio(samples=44, transparent=False, width=720, height=1280, quality=84)
    scene = bpy.context.scene
    scene.view_settings.exposure = 0.02

    # Rich Deep Twilight Royal Indigo Sky Dome (calm center behind 8x8 board)
    if not scene.world:
        scene.world = bpy.data.worlds.new("ClassicArenaSky")
    world = scene.world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    bg = nt.nodes.new("ShaderNodeBackground")
    w_out = nt.nodes.new("ShaderNodeOutputWorld")

    cr = ramp.color_ramp
    cr.interpolation = "EASE"
    cr.elements[0].position = 0.40
    cr.elements[0].color = (0.025, 0.065, 0.22, 1.0)
    cr.elements[1].position = 0.86
    cr.elements[1].color = (0.008, 0.022, 0.09, 1.0)
    h_glow = cr.elements.new(0.50)
    h_glow.color = (0.09, 0.20, 0.46, 1.0)

    inp(bg, "Strength").default_value = 0.95
    nt.links.new(out(tc, "Generated"), sep.inputs[0])
    nt.links.new(out(sep, "Z"), ramp.inputs[0])
    nt.links.new(out(ramp, "Color"), bg.inputs[0])
    nt.links.new(out(bg, "Background"), w_out.inputs[0])

    # Materials (travertine limestone + royal sapphire + forged gold)
    travertine = make_sculpted_mat("Arena_Travertine", (0.58, 0.48, 0.36), (0.16, 0.12, 0.10), roughness=0.58, coat=0.05, bump_scale=24.0, bump_strength=0.045)
    marble_col = make_sculpted_mat("Arena_MarbleCol", (0.64, 0.56, 0.46), (0.20, 0.18, 0.22), roughness=0.45, coat=0.15, bump_scale=18.0, bump_strength=0.03)
    sapphire_stone = make_sculpted_mat("Arena_SapphireStone", (0.04, 0.11, 0.34), (0.01, 0.03, 0.12), roughness=0.42, coat=0.25, bump_scale=24.0, bump_strength=0.035)
    gold_trim = make_sculpted_mat("Arena_GoldTrim", (0.94, 0.68, 0.14), (0.36, 0.20, 0.03), roughness=0.22, metallic=0.95, coat=0.35, bump_strength=0.015)
    banner_blue = make_sculpted_mat("Arena_BannerBlue", (0.05, 0.26, 0.72), (0.015, 0.08, 0.26), roughness=0.72, coat=0.0, bump_scale=42.0, bump_strength=0.035)
    torch_flame = make_sculpted_mat("Arena_TorchFlame", (1.0, 0.66, 0.16), (1.0, 0.36, 0.04), roughness=0.3, em_strength=14.0, bump_strength=0.0)
    star_mat = make_sculpted_mat("Arena_Stars", (0.96, 0.92, 0.78), (0.96, 0.92, 0.78), roughness=0.2, em_strength=4.5, bump_strength=0.0)

    # Arena floor with travertine paver texture + golden octagon crest inlay
    floor_mat = bpy.data.materials.new("Arena_TiledFloorMat")
    floor_mat.use_nodes = True
    fnt = floor_mat.node_tree
    fbsdf = next(n for n in fnt.nodes if n.type == "BSDF_PRINCIPLED")
    ftc = fnt.nodes.new("ShaderNodeTexCoord")
    fbrick = fnt.nodes.new("ShaderNodeTexBrick")
    inp(fbrick, "Scale").default_value = 4.5
    inp(fbrick, "Mortar Size").default_value = 0.025
    inp(fbrick, "Mortar Smooth").default_value = 0.2
    inp(fbrick, "Color1").default_value = (0.52, 0.44, 0.34, 1.0)
    inp(fbrick, "Color2").default_value = (0.44, 0.37, 0.29, 1.0)
    inp(fbrick, "Mortar").default_value = (0.18, 0.15, 0.16, 1.0)
    inp(fbsdf, "Roughness").default_value = 0.46
    fbump = fnt.nodes.new("ShaderNodeBump")
    inp(fbump, "Strength").default_value = 0.08
    fnt.links.new(out(ftc, "Object"), fbrick.inputs[0])
    fnt.links.new(out(fbrick, "Color"), inp(fbsdf, "Base Color"))
    fnt.links.new(out(fbrick, "Fac"), inp(fbump, "Height"))
    fnt.links.new(out(fbump, "Normal"), inp(fbsdf, "Normal"))

    bpy.ops.mesh.primitive_plane_add(size=22.0, location=(0.0, 5.5, 0.0))
    assign_mat(bpy.context.active_object, floor_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=2.35, depth=0.04, location=(0.0, 4.8, 0.02))
    assign_mat(bpy.context.active_object, gold_trim)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=2.02, depth=0.05, location=(0.0, 4.8, 0.025))
    assign_mat(bpy.context.active_object, sapphire_stone)

    # Distant curved Roman Colosseum Arched Gallery (continuous 13-bay wide stadium curve)
    for idx in range(13):
        ang = math.radians(-66 + idx * 11)
        wx = math.sin(ang) * 10.6
        wy = 1.6 + math.cos(ang) * 9.4
        build_arch_segment(f"HorizonArch_{idx}", (wx, wy, 0.0), -ang, width=2.15, height=2.75, depth=0.65, pier_mat=travertine, trim_mat=gold_trim)
        # Upper second-tier smaller gallery arches above
        build_arch_segment(f"HorizonUpperArch_{idx}", (wx, wy, 2.95), -ang, width=2.15, height=1.75, depth=0.55, pier_mat=sapphire_stone, trim_mat=gold_trim)

    # Side stepped fluted colonnade wings with carved arched alcoves, warm glowing torches & swallowtail banners
    for side in (-1, 1):
        # Outer arched side wall behind columns (grounds side galleries like real colosseum corridors)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 3.65, 5.2, 2.25))
        side_wall = bpy.context.active_object
        side_wall.scale = (0.6, 8.2, 4.5)
        bpy.ops.object.transform_apply(scale=True)
        assign_mat(side_wall, sapphire_stone)

        for idx_c, tier_y in enumerate((2.2, 4.8, 7.4)):
            px = side * (2.52 + idx_c * 0.28)
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, tier_y, 0.28))
            pl = bpy.context.active_object
            pl.scale = (0.86, 0.86, 0.56)
            bpy.ops.object.transform_apply(scale=True)
            add_bevel(pl, width=0.04, segments=2)
            assign_mat(pl, sapphire_stone)

            bpy.ops.mesh.primitive_torus_add(major_radius=0.33, minor_radius=0.06, major_segments=20, minor_segments=10, location=(px, tier_y, 0.60))
            smooth_obj(bpy.context.active_object)
            assign_mat(bpy.context.active_object, gold_trim)

            bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.28, depth=3.2, location=(px, tier_y, 2.24))
            col_shaft = bpy.context.active_object
            smooth_obj(col_shaft)
            assign_mat(col_shaft, marble_col)

            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, tier_y, 3.96))
            cap = bpy.context.active_object
            cap.scale = (0.78, 0.78, 0.28)
            bpy.ops.object.transform_apply(scale=True)
            add_bevel(cap, width=0.03, segments=2)
            assign_mat(cap, gold_trim)

            # Warm glowing torch sconce & tapered banner
            if idx_c < 2:
                tx = px - side * 0.44
                bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.055, radius2=0.145, depth=0.36, location=(tx, tier_y - 0.14, 2.22))
                assign_mat(bpy.context.active_object, gold_trim)

                bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.13, location=(tx, tier_y - 0.14, 2.50))
                fl = bpy.context.active_object
                fl.scale = (0.85, 0.85, 1.55)
                assign_mat(fl, torch_flame)

                bpy.ops.object.light_add(type="POINT", location=(tx - side * 0.20, tier_y - 0.22, 2.56))
                pt = bpy.context.active_object
                pt.data.energy = 135.0
                pt.data.color = (1.0, 0.64, 0.22)
                pt.data.shadow_soft_size = 0.30

                bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.035, depth=0.62, location=(tx, tier_y + 0.06, 1.88))
                rod = bpy.context.active_object
                rod.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
                assign_mat(rod, gold_trim)

                # Tapered royal banner with gold center trim
                bpy.ops.mesh.primitive_cube_add(size=1.0, location=(tx, tier_y + 0.06, 1.32))
                bn = bpy.context.active_object
                bn.scale = (0.04, 0.48, 1.08)
                assign_mat(bn, banner_blue)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 2.96, 4.8, 4.30))
        beam = bpy.context.active_object
        beam.scale = (1.05, 7.2, 0.46)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(beam, width=0.04, segments=2)
        assign_mat(beam, travertine)

        # Gold upper cornice trim along side cornice
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 2.45, 4.8, 4.54))
        gtrim = bpy.context.active_object
        gtrim.scale = (0.14, 7.2, 0.14)
        bpy.ops.object.transform_apply(scale=True)
        assign_mat(gtrim, gold_trim)

    # Bottom foreground carved stone balustrade piers + steps
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 1.48, 0.9, 0.26))
        pier = bpy.context.active_object
        pier.scale = (1.45, 0.34, 0.52)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(pier, width=0.04, segments=2)
        assign_mat(pier, travertine)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.85, 0.9, 0.56))
        orb_pad = bpy.context.active_object
        orb_pad.scale = (0.36, 0.36, 0.10)
        bpy.ops.object.transform_apply(scale=True)
        add_bevel(orb_pad, width=0.02, segments=2)
        assign_mat(orb_pad, gold_trim)

    # Atmospheric sapphire-blue distance mist box (Cycles Principled Volume softening horizon cleanly)
    vol_mat = bpy.data.materials.new("Arena_HorizonMistVol")
    vol_mat.use_nodes = True
    vnt = vol_mat.node_tree
    vnt.nodes.clear()
    pvol = vnt.nodes.new("ShaderNodeVolumePrincipled")
    vout = vnt.nodes.new("ShaderNodeOutputMaterial")
    inp(pvol, "Color").default_value = (0.30, 0.52, 0.95, 1.0)
    inp(pvol, "Density").default_value = 0.045
    inp(pvol, "Anisotropy").default_value = 0.35
    vnt.links.new(out(pvol, "Volume"), inp(vout, "Volume"))

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 9.2, 2.8))
    mist_box = bpy.context.active_object
    mist_box.scale = (20.0, 9.0, 9.0)
    bpy.ops.object.transform_apply(scale=True)
    assign_mat(mist_box, vol_mat)

    # Warm dusk key light from 135 deg top-left + cool sapphire atmospheric fill
    bpy.ops.object.light_add(type="AREA", location=(-4.5, 0.5, 7.4))
    key = bpy.context.active_object
    key.data.energy = 650.0
    key.data.size = 4.2
    key.data.color = (1.0, 0.88, 0.72)
    key.rotation_euler = (Vector((0.0, 5.4, 1.0)) - key.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.object.light_add(type="AREA", location=(4.0, 1.5, 5.0))
    fill = bpy.context.active_object
    fill.data.energy = 280.0
    fill.data.size = 5.0
    fill.data.color = (0.38, 0.62, 1.0)
    fill.rotation_euler = (Vector((0.0, 5.0, 1.2)) - fill.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.object.camera_add(location=(0.0, -2.3, 2.35))
    cam = bpy.context.active_object
    cam.name = "ArenaCamera"
    cam.data.lens = 25.0
    cam.rotation_euler = (Vector((0.0, 6.2, 1.95)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ART_DIR, "v2_theme_classic_arena.blend"))

    p_full = os.path.join(OUT_THEME, "classic-arena.webp")
    p_thumb = os.path.join(OUT_THEME_THUMB, "classic-arena.webp")
    scene.render.filepath = p_full
    bpy.ops.render.render(write_still=True)
    save_resized_webp(p_full, p_thumb, 360, 640, quality=80, rgba=False)


def main():
    t0 = time.time()
    render_vertical_slice_assets()
    render_classic_arena_theme()
    print(f"VERTICAL_SLICE_DONE in {round(time.time() - t0, 2)}s")


if __name__ == "__main__":
    main()
