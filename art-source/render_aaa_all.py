import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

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


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear(hex_str):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b)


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
    if obj.data and hasattr(obj.data, "polygons"):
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
    add_area("KeyLight_135", (-2.6, -2.8, 3.6), center, 240, 2.4, (1.0, 0.97, 0.90))
    add_area("FillLight_Sapphire", (2.8, -2.5, 1.3), center, 110, 3.2, (0.50, 0.78, 1.0))
    add_area("RimLight_Back", (0.5, 3.0, 2.7), center, 210, 2.2, (1.0, 0.94, 0.78))


# ==============================================================================
# SHARED PBR MATERIAL FACTORIES
# ==============================================================================
def make_ceramic_pbr(name, rgb, roughness=0.22, metallic=0.05, coat=0.65, em_strength=0.04, grain=0.035):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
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

    if grain > 0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        bump = nt.nodes.new("ShaderNodeBump")
        inp(noise, "Scale").default_value = 28.0
        inp(noise, "Detail").default_value = 4.0
        inp(bump, "Strength").default_value = grain
        inp(bump, "Distance").default_value = 0.02
        nt.links.new(out(tex_coord, "Object"), noise.inputs[0])
        nt.links.new(out(noise, "Fac"), inp(bump, "Height"))
        nt.links.new(out(bump, "Normal"), inp(bsdf, "Normal"))
    return mat


def make_metallic_pbr(name, rgb, metallic=0.82, roughness=0.17, coat=0.55, em_rgb=None, em_strength=0.07):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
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
        inp(bsdf, "Coat Roughness").default_value = 0.06
    if inp(bsdf, "Emission Color"):
        ec = em_rgb if em_rgb is not None else rgb
        inp(bsdf, "Emission Color").default_value = (*ec, 1.0)
        inp(bsdf, "Emission Strength").default_value = em_strength
    return mat


def make_gold_pbr(name="AAARoyalGold"):
    return make_metallic_pbr(name, (1.0, 0.74, 0.10), metallic=0.80, roughness=0.17, coat=0.55, em_rgb=(1.0, 0.68, 0.08), em_strength=0.08)


def make_silver_gold_pbr(name="AAASilverGold"):
    return make_metallic_pbr(name, (0.94, 0.89, 0.76), metallic=0.84, roughness=0.15, coat=0.55, em_rgb=(0.85, 0.82, 0.70), em_strength=0.05)


def make_crystal_pbr(name, rgb, em_strength=0.35, roughness=0.06):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    inp(bsdf, "Base Color").default_value = (*rgb, 1.0)
    inp(bsdf, "Metallic").default_value = 0.20
    inp(bsdf, "Roughness").default_value = roughness
    if inp(bsdf, "Coat Weight"):
        inp(bsdf, "Coat Weight").default_value = 1.0
    if inp(bsdf, "Coat Roughness"):
        inp(bsdf, "Coat Roughness").default_value = 0.03
    if inp(bsdf, "Emission Color"):
        inp(bsdf, "Emission Color").default_value = (*rgb, 1.0)
        inp(bsdf, "Emission Strength").default_value = em_strength
    return mat


# ==============================================================================
# SHARED BMESH GEOMETRY HELPERS
# ==============================================================================
def make_half_arch(name, radius, width_x, z_scale=0.76, segs=32, z_base=0.40):
    bm = bmesh.new()
    half_x = width_x * 0.5
    left_verts, right_verts = [], []
    for i in range(segs + 1):
        ang = math.pi * (1.0 - i / segs)
        vy = -math.cos(ang) * radius
        vz = z_base + math.sin(ang) * radius * z_scale
        left_verts.append(bm.verts.new((-half_x, vy, vz)))
        right_verts.append(bm.verts.new((half_x, vy, vz)))
    bm.faces.new(left_verts)
    bm.faces.new(list(reversed(right_verts)))
    for i in range(segs):
        bm.faces.new([left_verts[i], right_verts[i], right_verts[i + 1], left_verts[i + 1]])
    bm.faces.new([left_verts[-1], right_verts[-1], right_verts[0], left_verts[0]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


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


def make_swept_feather(name, side, z_base, length_x, chord_z, arch_z, y_off):
    bm = bmesh.new()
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
        py = y_off + u * 0.14
        hz = chord_z * wf * 0.5
        hy = 0.055 * tf
        ring = [
            bm.verts.new((px, py - hy, pz)),
            bm.verts.new((px, py, pz + hz)),
            bm.verts.new((px, py + hy, pz)),
            bm.verts.new((px, py, pz - hz * 0.82)),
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


def make_faceted_gem(name, core_mat, table_mat, n=8, table_r=0.24, girdle_r=0.42, cz=0.29, z_stretch=1.18):
    bm = bmesh.new()
    table_y, girdle_y, back_y = -0.24, -0.14, -0.04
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
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(core_mat)
    obj.data.materials.append(table_mat)
    obj.scale = (1.0, 1.0, z_stretch)
    return obj


def make_lathe(name, profile_rz, segs=40):
    """Build a watertight surface of revolution around Z from (radius, z) profile points."""
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r <= 1e-4:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            ring = []
            for i in range(segs):
                a = i * 2.0 * math.pi / segs
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) > 1:
            for i in range(segs):
                bm.faces.new([r0[0], r1[i], r1[(i + 1) % segs]])
        elif len(r0) > 1 and len(r1) == 1:
            for i in range(segs):
                bm.faces.new([r0[i], r1[0], r0[(i + 1) % segs]])
        elif len(r0) > 1 and len(r1) > 1:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new([r0[i], r1[i], r1[ni], r0[ni]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def make_tube_curve(name, pts_xyz, radius=0.045, bevel_res=5, mat=None):
    curve_data = bpy.data.curves.new(name + "Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(pts_xyz) - 1)
    for i, p in enumerate(pts_xyz):
        spline.points[i].co = (p[0], p[1], p[2], 1.0)
    spline.use_endpoint_u = True
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def make_star_mesh(name, outer_r=0.22, inner_r=0.095, depth=0.07, pts_count=5):
    bm = bmesh.new()
    front, back = [], []
    for i in range(pts_count * 2):
        ang = math.pi / 2 + i * math.pi / pts_count
        r = outer_r if i % 2 == 0 else inner_r
        x, z = math.cos(ang) * r, math.sin(ang) * r
        front.append(bm.verts.new((x, -depth * 0.5, z)))
        back.append(bm.verts.new((x, depth * 0.5, z)))
    c_f = bm.verts.new((0.0, -depth * 0.85, 0.0))
    c_b = bm.verts.new((0.0, depth * 0.6, 0.0))
    n = len(front)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new([c_f, front[i], front[ni]])
        bm.faces.new([c_b, back[ni], back[i]])
        bm.faces.new([front[i], back[i], back[ni], front[ni]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def add_micro_emblem_3d(emblem_kind, y_face, mat, scale=1.0):
    created = []
    if emblem_kind == "dot":
        bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.165 * scale, depth=0.07 * scale, location=(0.0, y_face, 0.0))
        d = bpy.context.active_object
        d.rotation_euler = (math.radians(90), 0.0, 0.0)
        d.data.materials.append(mat)
        add_bevel(d, 0.022 * scale, 3)
        smooth(d)
        created.append(d)
    elif emblem_kind == "diamond":
        bpy.ops.mesh.primitive_cube_add(size=0.28 * scale, location=(0.0, y_face, 0.0))
        d = bpy.context.active_object
        d.scale = (1.0, 0.25, 1.0)
        d.rotation_euler = (0.0, math.radians(45), 0.0)
        d.data.materials.append(mat)
        add_bevel(d, 0.024 * scale, 3)
        smooth(d)
        created.append(d)
    elif emblem_kind == "bar":
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, y_face, 0.0))
        b = bpy.context.active_object
        b.scale = (0.38 * scale, 0.07 * scale, 0.125 * scale)
        b.data.materials.append(mat)
        add_bevel(b, 0.032 * scale, 3)
        smooth(b)
        created.append(b)
    elif emblem_kind == "ring":
        bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=14, major_radius=0.145 * scale, minor_radius=0.042 * scale, location=(0.0, y_face, 0.0))
        t = bpy.context.active_object
        t.rotation_euler = (math.radians(90), 0.0, 0.0)
        t.data.materials.append(mat)
        smooth(t)
        created.append(t)
    elif emblem_kind == "cross":
        for rot in (0.0, math.radians(90)):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, y_face, 0.0))
            c = bpy.context.active_object
            c.scale = (0.34 * scale, 0.065 * scale, 0.095 * scale)
            c.rotation_euler = (0.0, rot, 0.0)
            c.data.materials.append(mat)
            add_bevel(c, 0.02 * scale, 3)
            smooth(c)
            created.append(c)
    elif emblem_kind == "chevron":
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.095 * scale, y_face, 0.0))
            arm = bpy.context.active_object
            arm.scale = (0.24 * scale, 0.065 * scale, 0.092 * scale)
            arm.rotation_euler = (0.0, math.radians(side * 38), 0.0)
            arm.data.materials.append(mat)
            add_bevel(arm, 0.02 * scale, 3)
            smooth(arm)
            created.append(arm)
    elif emblem_kind == "twin":
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.098 * scale, depth=0.068 * scale, location=(side * 0.135 * scale, y_face, 0.0))
            dot = bpy.context.active_object
            dot.rotation_euler = (math.radians(90), 0.0, 0.0)
            dot.data.materials.append(mat)
            add_bevel(dot, 0.018 * scale, 3)
            smooth(dot)
            created.append(dot)
    return created


# ==============================================================================
# GROUP 1: 7 CERAMIC BLOCK TILES (256x256, Orthographic)
# ==============================================================================
BLOCK_TILE_SPECS = [
    ("sky", "#38bdf8", "dot"),
    ("rose", "#fb7185", "diamond"),
    ("amber", "#fbbf24", "bar"),
    ("emerald", "#34d399", "ring"),
    ("violet", "#a78bfa", "cross"),
    ("orange", "#fb923c", "chevron"),
    ("teal", "#2dd4bf", "twin"),
]


def build_block_tile(col, color_id, hex_color, emblem):
    base_rgb = hex_to_linear(hex_color)
    plat_rgb = tuple(min(1.0, c * 1.18 + 0.05) for c in base_rgb)
    rim_rgb = tuple(max(0.015, c * 0.14) for c in base_rgb)
    # Keep dark navy bias on rim consistent with studio tokens
    rim_rgb = (rim_rgb[0] * 0.6 + 0.015, rim_rgb[1] * 0.6 + 0.025, rim_rgb[2] * 0.7 + 0.08)

    rim_mat = make_ceramic_pbr(f"TileRim_{color_id}", rim_rgb, roughness=0.28, metallic=0.12, coat=0.5, em_strength=0.02)
    body_mat = make_ceramic_pbr(f"TileBody_{color_id}", base_rgb, roughness=0.20, metallic=0.04, coat=0.72, em_strength=0.06)
    plat_mat = make_ceramic_pbr(f"TilePlat_{color_id}", plat_rgb, roughness=0.18, metallic=0.04, coat=0.78, em_strength=0.08)
    emblem_mat = make_ceramic_pbr(f"TileEmblem_{color_id}", (0.94, 0.98, 1.0), roughness=0.13, metallic=0.04, coat=0.92, em_strength=0.20, grain=0.0)

    objs = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.14, 0.0))
    rim = bpy.context.active_object
    rim.scale = (1.02, 0.22, 1.02)
    rim.data.materials.append(rim_mat)
    add_bevel(rim, 0.075, 4)
    smooth(rim)
    objs.append(rim)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    body = bpy.context.active_object
    body.scale = (0.94, 0.30, 0.94)
    body.data.materials.append(body_mat)
    add_bevel(body, 0.085, 5)
    smooth(body)
    objs.append(body)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.155, 0.0))
    plat = bpy.context.active_object
    plat.scale = (0.64, 0.06, 0.64)
    plat.data.materials.append(plat_mat)
    add_bevel(plat, 0.055, 4)
    smooth(plat)
    objs.append(plat)

    objs.extend(add_micro_emblem_3d(emblem, -0.195, emblem_mat, scale=1.0))
    attach_col(objs, col)


# ==============================================================================
# GROUP 2: 3 BLOCK SET CLUSTERS (512x512, Perspective)
# ==============================================================================
def build_block_set(col, variant):
    gold = make_gold_pbr("BlockSetGold")
    ivory = make_ceramic_pbr("BlockSetIvory", (0.95, 0.98, 1.0), roughness=0.14, coat=0.9, em_strength=0.18, grain=0.0)

    if variant == "default":
        colors = [
            ("#38bdf8", "dot"),
            ("#fb7185", "diamond"),
            ("#fbbf24", "bar"),
            ("#34d399", "ring"),
            ("#a78bfa", "cross"),
        ]
    elif variant == "emerald":
        colors = [
            ("#10b981", "ring"),
            ("#34d399", "dot"),
            ("#059669", "diamond"),
            ("#6ee7b7", "twin"),
            ("#fbbf24", "bar"),
        ]
    else:  # gold
        colors = [
            ("#fbbf24", "diamond"),
            ("#f59e0b", "bar"),
            ("#fde047", "dot"),
            ("#fb923c", "chevron"),
            ("#38bdf8", "diamond"),
        ]

    # 5 isometric ceramic cubes stacked in an appealing 3D L/pyramid cluster
    positions = [
        (-0.46, 0.46, -0.30),
        (0.46, 0.46, -0.30),
        (-0.46, -0.46, -0.30),
        (0.46, -0.46, -0.30),
        (-0.46, 0.46, 0.62),
    ]
    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.0))
    root = bpy.context.active_object
    root.name = f"BlockSetRoot_{variant}"

    for i, pos in enumerate(positions):
        hex_c, emb = colors[i]
        rgb = hex_to_linear(hex_c)
        mat = make_ceramic_pbr(f"BSet_{variant}_{i}", rgb, roughness=0.19, metallic=0.18 if variant == "gold" else 0.05, coat=0.78, em_strength=0.07)
        if variant == "gold" and i < 4:
            mat = make_metallic_pbr(f"BSetGoldMet_{i}", rgb, metallic=0.72, roughness=0.18, coat=0.65, em_strength=0.08)

        bpy.ops.mesh.primitive_cube_add(size=0.86, location=pos)
        cube = bpy.context.active_object
        cube.data.materials.append(mat)
        add_bevel(cube, 0.08, 4)
        smooth(cube)
        cube.parent = root
        objs.append(cube)

        # Raised top plateau highlight pad
        bpy.ops.mesh.primitive_cube_add(size=0.58, location=(pos[0], pos[1], pos[2] + 0.425))
        pad = bpy.context.active_object
        pad.scale = (1.0, 1.0, 0.08)
        pad.data.materials.append(gold if variant == "gold" and i == 4 else mat)
        add_bevel(pad, 0.025, 3)
        smooth(pad)
        pad.parent = root
        objs.append(pad)

        # Emblem flat on the top face of cube via wrapper Empty (skip hero jewel slot on emerald/gold)
        if i in (2, 4) or (i == 3 and variant == "default"):
            emb_wrap = bpy.data.objects.new(f"EmbWrap_{variant}_{i}", None)
            bpy.context.collection.objects.link(emb_wrap)
            emb_wrap.location = (pos[0], pos[1], pos[2] + 0.465)
            emb_wrap.rotation_euler = (math.radians(-90), 0.0, 0.0)
            emb_wrap.parent = root
            objs.append(emb_wrap)
            emb_parts = add_micro_emblem_3d(emb, 0.0, ivory, scale=0.82)
            for ep in emb_parts:
                ep.parent = emb_wrap
                objs.append(ep)

    if variant in ("emerald", "gold"):
        # Central faceted jewel seated directly on front-right block top pad
        gem_mat = make_crystal_pbr(f"BSetGem_{variant}", (0.20, 0.92, 0.65) if variant == "emerald" else (0.20, 0.88, 1.0), em_strength=0.32)
        gem_top = make_crystal_pbr(f"BSetGemTop_{variant}", (0.55, 0.98, 0.80) if variant == "emerald" else (0.52, 0.96, 1.0), em_strength=0.40)
        gem = make_faceted_gem(f"BSetCenterGem_{variant}", gem_mat, gem_top, n=8, table_r=0.14, girdle_r=0.24, cz=0.0, z_stretch=1.0)
        gem.rotation_euler = (math.radians(-90), 0.0, 0.0)
        gem.location = (0.46, -0.46, 0.22)
        gem.parent = root
        objs.append(gem)

    root.rotation_euler = (0.0, 0.0, math.radians(-16))
    objs.append(root)
    attach_col(objs, col)


# ==============================================================================
# GROUP 3: 8 LEAGUE CRESTS (512x512, Perspective)
# ==============================================================================
def get_crest_specs():
    return {
    "crest-bronze": {
        "outer": make_metallic_pbr("CrestBronzeRim", (0.76, 0.44, 0.22), metallic=0.78, roughness=0.22, coat=0.45, em_strength=0.05),
        "inner": make_ceramic_pbr("CrestBronzeCore", (0.20, 0.11, 0.08), roughness=0.28, metallic=0.15, coat=0.55, em_strength=0.03),
        "wing_a": make_metallic_pbr("CrestBronzeWing", (0.86, 0.56, 0.32), metallic=0.82, roughness=0.19, coat=0.5, em_strength=0.04),
        "wing_b": make_metallic_pbr("CrestBronzeWingDark", (0.64, 0.36, 0.18), metallic=0.78, roughness=0.22, coat=0.45, em_strength=0.03),
        "gem_a": make_crystal_pbr("GemAmberCore", (1.0, 0.55, 0.12), em_strength=0.26),
        "gem_b": make_crystal_pbr("GemAmberTable", (1.0, 0.82, 0.35), em_strength=0.32),
        "feathers": 2,
        "crown": False,
    },
    "crest-silver": {
        "outer": make_metallic_pbr("CrestSilverRim", (0.84, 0.88, 0.94), metallic=0.86, roughness=0.16, coat=0.6, em_strength=0.05),
        "inner": make_ceramic_pbr("CrestSilverCore", (0.12, 0.20, 0.34), roughness=0.24, metallic=0.16, coat=0.65, em_strength=0.04),
        "wing_a": make_metallic_pbr("CrestSilverWingA", (0.94, 0.96, 1.0), metallic=0.88, roughness=0.14, coat=0.6, em_strength=0.05),
        "wing_b": make_metallic_pbr("CrestSilverWingB", (0.68, 0.76, 0.88), metallic=0.84, roughness=0.18, coat=0.55, em_strength=0.04),
        "gem_a": make_crystal_pbr("GemIceCore", (0.35, 0.82, 1.0), em_strength=0.26),
        "gem_b": make_crystal_pbr("GemIceTable", (0.76, 0.95, 1.0), em_strength=0.34),
        "feathers": 2,
        "crown": False,
    },
    "crest-gold": {
        "outer": None,  # uses royal gold
        "inner": make_ceramic_pbr("CrestGoldCore", (0.08, 0.16, 0.38), roughness=0.22, metallic=0.14, coat=0.72, em_strength=0.04),
        "wing_a": None,
        "wing_b": None,
        "gem_a": make_crystal_pbr("GemSunCore", (1.0, 0.72, 0.08), em_strength=0.28),
        "gem_b": make_crystal_pbr("GemSunTable", (1.0, 0.92, 0.40), em_strength=0.36),
        "feathers": 3,
        "crown": False,
    },
    "sample-league-crest": {
        "outer": None,  # exact approved Diamond Pilot
        "inner": make_ceramic_pbr("CrestEnameledSapphire", (0.07, 0.16, 0.42), roughness=0.22, metallic=0.14, coat=0.72, em_strength=0.04),
        "wing_a": None,
        "wing_b": None,
        "gem_a": make_crystal_pbr("CrestDiamondCore", (0.07, 0.66, 0.98), em_strength=0.22),
        "gem_b": make_crystal_pbr("CrestDiamondTable", (0.36, 0.90, 1.0), em_strength=0.28),
        "feathers": 3,
        "crown": False,
    },
    "crest-master": {
        "outer": None,
        "inner": make_ceramic_pbr("CrestAmethystCore", (0.24, 0.09, 0.44), roughness=0.20, metallic=0.15, coat=0.75, em_strength=0.05),
        "wing_a": None,
        "wing_b": make_metallic_pbr("CrestAmethystWing", (0.62, 0.38, 0.94), metallic=0.75, roughness=0.18, coat=0.6, em_strength=0.06),
        "gem_a": make_crystal_pbr("GemAmethystCore", (0.58, 0.25, 1.0), em_strength=0.28),
        "gem_b": make_crystal_pbr("GemAmethystTable", (0.82, 0.62, 1.0), em_strength=0.36),
        "feathers": 3,
        "crown": "tip",
    },
    "crest-grandmaster": {
        "outer": make_metallic_pbr("CrestGMRim", (0.18, 0.18, 0.26), metallic=0.86, roughness=0.16, coat=0.65, em_strength=0.04),
        "inner": make_ceramic_pbr("CrestRubyCore", (0.48, 0.05, 0.14), roughness=0.20, metallic=0.14, coat=0.76, em_strength=0.05),
        "wing_a": None,
        "wing_b": make_metallic_pbr("CrestRubyWing", (0.94, 0.22, 0.34), metallic=0.74, roughness=0.18, coat=0.6, em_strength=0.06),
        "gem_a": make_crystal_pbr("GemRubyCore", (0.98, 0.12, 0.28), em_strength=0.30),
        "gem_b": make_crystal_pbr("GemRubyTable", (1.0, 0.56, 0.64), em_strength=0.38),
        "feathers": 3,
        "crown": "horns",
    },
    "crest-legend": {
        "outer": None,
        "inner": make_ceramic_pbr("CrestLegendCore", (0.04, 0.34, 0.26), roughness=0.19, metallic=0.14, coat=0.78, em_strength=0.05),
        "wing_a": None,
        "wing_b": None,
        "gem_a": make_crystal_pbr("GemEmeraldCore", (0.08, 0.84, 0.52), em_strength=0.28),
        "gem_b": make_crystal_pbr("GemEmeraldTable", (0.52, 1.0, 0.80), em_strength=0.36),
        "feathers": 4,
        "crown": "star_crown",
    },
    "crest-emperor": {
        "outer": None,
        "inner": make_ceramic_pbr("CrestEmperorCore", (0.04, 0.08, 0.28), roughness=0.18, metallic=0.20, coat=0.82, em_strength=0.05),
        "wing_a": None,
        "wing_b": None,
        "gem_a": make_crystal_pbr("GemEmperorCore", (1.0, 0.78, 0.12), em_strength=0.32),
        "gem_b": make_crystal_pbr("GemEmperorTable", (1.0, 0.96, 0.62), em_strength=0.40),
        "feathers": 4,
        "crown": "royal_crown",
    },
    }


def build_league_crest(col, key):
    gold = make_gold_pbr("CrestRoyalGold")
    silver_gold = make_silver_gold_pbr("CrestWingAlloy")
    spec = get_crest_specs()[key]

    outer_mat = spec["outer"] or gold
    inner_mat = spec["inner"]
    wing_a = spec["wing_a"] or (gold if key in ("crest-gold", "crest-emperor") else silver_gold)
    wing_b = spec["wing_b"] or (silver_gold if key in ("crest-gold", "crest-legend", "crest-emperor") else gold)

    objs = []
    outer_pts = [
        (-0.68, 0.50), (-0.36, 0.66), (-0.18, 0.60), (0.0, 0.78),
        (0.18, 0.60), (0.36, 0.66), (0.68, 0.50), (0.62, -0.10),
        (0.36, -0.54), (0.0, -0.78), (-0.36, -0.54), (-0.62, -0.10),
    ]
    rim = make_beveled_shield(f"{key}_Outer", outer_pts, depth=0.17)
    rim.data.materials.append(outer_mat)
    add_bevel(rim, 0.032, 3)
    smooth(rim)
    objs.append(rim)

    inner_pts = [
        (-0.54, 0.41), (-0.28, 0.52), (0.0, 0.60), (0.28, 0.52),
        (0.54, 0.41), (0.49, -0.08), (0.28, -0.44), (0.0, -0.62),
        (-0.28, -0.44), (-0.49, -0.08),
    ]
    core = make_beveled_shield(f"{key}_Inner", inner_pts, depth=0.22)
    core.data.materials.append(inner_mat)
    add_bevel(core, 0.025, 3)
    smooth(core)
    objs.append(core)

    # Wings (2, 3 or 4 sculpted tapered feathers per side)
    if spec["feathers"] == 2:
        feather_specs = [(0.42, 0.56, 0.23, 0.24, 0.04), (0.20, 0.44, 0.19, 0.08, 0.07)]
    elif spec["feathers"] == 3:
        feather_specs = [(0.46, 0.72, 0.24, 0.34, 0.03), (0.28, 0.58, 0.20, 0.18, 0.06), (0.11, 0.44, 0.17, 0.04, 0.09)]
    else:
        feather_specs = [(0.54, 0.84, 0.25, 0.46, 0.02), (0.37, 0.70, 0.21, 0.28, 0.05), (0.20, 0.56, 0.18, 0.12, 0.08), (0.04, 0.42, 0.15, -0.02, 0.11)]

    for side in (-1, 1):
        for idx, (fz, flen, fw, arch, fy) in enumerate(feather_specs):
            feather = make_swept_feather(f"{key}_Feather_{'L' if side < 0 else 'R'}_{idx}", side, fz, flen, fw, arch, fy)
            feather.data.materials.append(wing_a if idx % 2 == 0 else wing_b)
            add_bevel(feather, 0.018, 2)
            smooth(feather)
            objs.append(feather)

    # Tier-specific crown or crest ornaments (physically anchored into shield peak)
    crown_kind = spec["crown"]
    if crown_kind == "tip":
        star = make_star_mesh(f"{key}_TopStar", outer_r=0.19, inner_r=0.085, depth=0.08, pts_count=4)
        star.location = (0.0, -0.04, 1.07)
        star.data.materials.append(gold)
        add_bevel(star, 0.012, 2)
        smooth(star)
        objs.append(star)
    elif crown_kind == "horns":
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.115, radius2=0.02, depth=0.36, location=(side * 0.43, 0.0, 0.96))
            horn = bpy.context.active_object
            horn.rotation_euler = (0.0, math.radians(side * 22), 0.0)
            horn.data.materials.append(gold)
            smooth(horn)
            objs.append(horn)
    elif crown_kind in ("star_crown", "royal_crown"):
        band_w = 0.66 if crown_kind == "star_crown" else 0.82
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.96))
        c_band = bpy.context.active_object
        c_band.scale = (band_w, 0.14, 0.11)
        c_band.data.materials.append(gold)
        add_bevel(c_band, 0.025, 3)
        smooth(c_band)
        objs.append(c_band)

        spike_cfg = [(-0.24, 0.30, 14), (0.0, 0.42, 0), (0.24, 0.30, -14)] if crown_kind == "star_crown" else [(-0.32, 0.32, 16), (-0.16, 0.38, 8), (0.0, 0.46, 0), (0.16, 0.38, -8), (0.32, 0.32, -16)]
        for sx, sh, tilt in spike_cfg:
            tilt_rad = math.radians(-tilt)  # +tilt_y leans +X for negative sx? Wait: +Ry tilts +Z toward +X! So left (-sx) needs -angle to flare outward (-X)
            rot_y = math.radians(-tilt)
            base_z = 0.96
            cx = sx + math.sin(rot_y) * (sh * 0.45)
            cz = base_z + math.cos(rot_y) * (sh * 0.45)
            bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.095, radius2=0.02, depth=sh, location=(cx, 0.0, cz))
            sp = bpy.context.active_object
            sp.rotation_euler = (0.0, rot_y, 0.0)
            sp.data.materials.append(gold)
            smooth(sp)
            objs.append(sp)
            tip_x = sx + math.sin(rot_y) * (sh * 0.94)
            tip_z = base_z + math.cos(rot_y) * (sh * 0.94)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.055, location=(tip_x, 0.0, tip_z))
            orb = bpy.context.active_object
            orb.data.materials.append(gold if crown_kind == "royal_crown" else silver_gold)
            smooth(orb)
            objs.append(orb)

    gem = make_faceted_gem(f"{key}_CenterGem", spec["gem_a"], spec["gem_b"])
    objs.append(gem)
    attach_col(objs, col)


# ==============================================================================
# GROUP 4: 3 POWERUPS (512x512, Perspective)
# ==============================================================================
def build_powerup_bomb(col):
    obsidian = make_ceramic_pbr("BombObsidian", (0.05, 0.08, 0.16), roughness=0.18, metallic=0.35, coat=0.75, em_strength=0.02)
    gold = make_gold_pbr("BombRoyalGold")
    rope = make_ceramic_pbr("BombFuseRope", (0.82, 0.62, 0.32), roughness=0.65, metallic=0.0, coat=0.0, em_strength=0.03, grain=0.08)
    spark_core = make_crystal_pbr("BombSparkCore", (1.0, 0.92, 0.40), em_strength=2.2)
    spark_flame = make_crystal_pbr("BombSparkFlame", (1.0, 0.42, 0.05), em_strength=1.5)

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.25))
    root = bpy.context.active_object
    root.name = "BombRoot"

    bpy.ops.mesh.primitive_uv_sphere_add(segments=44, ring_count=28, radius=0.72, location=(0.0, 0.0, 0.12))
    body = bpy.context.active_object
    body.data.materials.append(obsidian)
    smooth(body)
    body.parent = root
    objs.append(body)

    # Gold neck collar + lip
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.25, depth=0.24, location=(0.0, 0.0, 0.79))
    neck = bpy.context.active_object
    neck.data.materials.append(gold)
    add_bevel(neck, 0.03, 3)
    smooth(neck)
    neck.parent = root
    objs.append(neck)

    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=14, major_radius=0.26, minor_radius=0.055, location=(0.0, 0.0, 0.88))
    lip = bpy.context.active_object
    lip.data.materials.append(gold)
    smooth(lip)
    lip.parent = root
    objs.append(lip)

    # Front royal gold emblem plate + cyan/amber core
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.24, depth=0.08, location=(0.0, -0.69, 0.14))
    badge = bpy.context.active_object
    badge.rotation_euler = (math.radians(82), 0.0, 0.0)
    badge.data.materials.append(gold)
    add_bevel(badge, 0.02, 2)
    smooth(badge)
    badge.parent = root
    objs.append(badge)

    star = make_star_mesh("BombEmblemStar", outer_r=0.17, inner_r=0.075, depth=0.06, pts_count=4)
    star.location = (0.0, -0.74, 0.14)
    star.rotation_euler = (math.radians(-8), 0.0, 0.0)
    star.data.materials.append(spark_flame)
    add_bevel(star, 0.01, 2)
    smooth(star)
    star.parent = root
    objs.append(star)

    # Curved rope fuse
    fuse = make_tube_curve("BombFuse", [(0.0, 0.0, 0.88), (0.06, -0.04, 1.12), (0.28, -0.06, 1.24), (0.44, -0.04, 1.12)], radius=0.042, mat=rope)
    fuse.parent = root
    objs.append(fuse)

    # Multi-pronged 3D spark star at fuse tip
    sp_main = make_star_mesh("BombSparkStarA", outer_r=0.25, inner_r=0.08, depth=0.08, pts_count=6)
    sp_main.location = (0.46, -0.04, 1.11)
    sp_main.data.materials.append(spark_core)
    smooth(sp_main)
    sp_main.parent = root
    objs.append(sp_main)

    sp_cross = make_star_mesh("BombSparkStarB", outer_r=0.20, inner_r=0.07, depth=0.07, pts_count=6)
    sp_cross.location = (0.46, -0.04, 1.11)
    sp_cross.rotation_euler = (0.0, math.radians(30), math.radians(65))
    sp_cross.data.materials.append(spark_flame)
    smooth(sp_cross)
    sp_cross.parent = root
    objs.append(sp_cross)

    root.rotation_euler = (math.radians(6), 0.0, math.radians(-18))
    objs.append(root)
    attach_col(objs, col)


def build_powerup_ice(col):
    ice_core = make_crystal_pbr("IceCrystalCore", (0.22, 0.84, 1.0), em_strength=0.30, roughness=0.07)
    ice_frost = make_crystal_pbr("IceFrostTip", (0.78, 0.96, 1.0), em_strength=0.38, roughness=0.10)
    sapphire_base = make_ceramic_pbr("IceSapphireSocket", (0.07, 0.24, 0.56), roughness=0.22, metallic=0.15, coat=0.72, em_strength=0.05)

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.25))
    root = bpy.context.active_object
    root.name = "IceRoot"

    # Dark-sapphire beveled pedestal crystal bed
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.48, depth=0.22, location=(0.0, 0.0, -0.40))
    bed = bpy.context.active_object
    bed.data.materials.append(sapphire_base)
    add_bevel(bed, 0.04, 2)
    smooth(bed)
    bed.parent = root
    objs.append(bed)

    # Radial cluster of 6 hexagonal crystal spires + 1 tall hero spire
    spires = [
        (0.0, 0.0, 0.18, 0.28, 1.25, 0.0, 0.0, ice_core),
        (-0.34, -0.10, 0.02, 0.18, 0.85, 16, -24, ice_frost),
        (0.36, -0.06, 0.04, 0.19, 0.90, 12, 26, ice_frost),
        (-0.20, 0.24, 0.06, 0.17, 0.82, -20, -14, ice_core),
        (0.24, 0.22, 0.05, 0.17, 0.84, -18, 18, ice_core),
        (0.0, -0.32, -0.06, 0.15, 0.68, 28, 0, ice_frost),
    ]
    for idx, (x, y, z, r, h, rx, ry, mat) in enumerate(spires):
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, radius2=0.025, depth=h, location=(x, y, z))
        sp = bpy.context.active_object
        sp.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(idx * 18))
        sp.data.materials.append(mat)
        add_bevel(sp, 0.015, 1)
        sp.parent = root
        objs.append(sp)

    # Crisp 6-pointed glowing snow-diamond jewel on the front face
    snow_gem = make_faceted_gem("IceCenterJewel", ice_core, ice_frost, n=6, table_r=0.14, girdle_r=0.25, cz=0.05, z_stretch=1.15)
    snow_gem.location = (0.0, -0.18, 0.12)
    snow_gem.parent = root
    objs.append(snow_gem)

    root.rotation_euler = (math.radians(8), 0.0, math.radians(14))
    objs.append(root)
    attach_col(objs, col)


def build_powerup_prism(col):
    gold = make_gold_pbr("PrismGoldRing")
    cyan_mat = make_crystal_pbr("PrismCyan", (0.20, 0.90, 1.0), em_strength=0.35, roughness=0.05)
    rose_mat = make_crystal_pbr("PrismRose", (0.98, 0.32, 0.62), em_strength=0.32, roughness=0.05)
    amber_mat = make_crystal_pbr("PrismAmber", (1.0, 0.78, 0.15), em_strength=0.34, roughness=0.05)
    emerald_mat = make_crystal_pbr("PrismEmerald", (0.15, 0.90, 0.60), em_strength=0.32, roughness=0.05)

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.28))
    root = bpy.context.active_object
    root.name = "PrismRoot"

    # Faceted tall octahedron prism with 4 rainbow-tinted facet materials
    bm = bmesh.new()
    top = bm.verts.new((0.0, 0.0, 0.95))
    bot = bm.verts.new((0.0, 0.0, -0.45))
    n = 6
    ring = [bm.verts.new((math.cos(i * 2 * math.pi / n) * 0.44, math.sin(i * 2 * math.pi / n) * 0.44, 0.25)) for i in range(n)]
    for i in range(n):
        ni = (i + 1) % n
        ft = bm.faces.new([ring[i], ring[ni], top])
        ft.material_index = i % 4
        fb = bm.faces.new([ring[ni], ring[i], bot])
        fb.material_index = (i + 2) % 4
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    pmesh = bpy.data.meshes.new("PrismCoreMesh")
    bm.to_mesh(pmesh)
    bm.free()

    prism = bpy.data.objects.new("PrismCrystalCore", pmesh)
    bpy.context.collection.objects.link(prism)
    for m in (cyan_mat, rose_mat, amber_mat, emerald_mat):
        prism.data.materials.append(m)
    prism.parent = root
    objs.append(prism)

    # Two intersecting satin-gold energy orbital rings
    for idx, rot in enumerate([(math.radians(66), math.radians(22), 0.0), (math.radians(-62), math.radians(-26), math.radians(30))]):
        bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=14, major_radius=0.72, minor_radius=0.042, location=(0.0, 0.0, 0.24))
        ring_obj = bpy.context.active_object
        ring_obj.rotation_euler = rot
        ring_obj.data.materials.append(gold)
        smooth(ring_obj)
        ring_obj.parent = root
        objs.append(ring_obj)

    # 3 tiny floating prismatic shards around rings
    shard_cfg = [(-0.74, -0.25, 0.56, rose_mat), (0.76, -0.18, 0.48, cyan_mat), (0.58, 0.22, -0.20, amber_mat)]
    for sx, sy, sz, smat in shard_cfg:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.095, location=(sx, sy, sz))
        sh = bpy.context.active_object
        sh.scale = (0.8, 0.8, 1.45)
        sh.data.materials.append(smat)
        sh.parent = root
        objs.append(sh)

    root.rotation_euler = (math.radians(6), 0.0, math.radians(-12))
    objs.append(root)
    attach_col(objs, col)


# ==============================================================================
# GROUP 5: 5 MAIN REWARD & PROGRESSION ASSETS (512x512, Perspective)
# ==============================================================================
def build_royal_chest(col):
    sapphire = make_ceramic_pbr("ChestRoyalSapphire", (0.10, 0.27, 0.66), roughness=0.22, metallic=0.08, coat=0.68, em_strength=0.04)
    navy_trim = make_ceramic_pbr("ChestInnerNavy", (0.05, 0.11, 0.28), roughness=0.35, metallic=0.10, coat=0.3, em_strength=0.02)
    gold = make_gold_pbr("ChestRoyalGold")
    coin_gold = make_gold_pbr("ChestCoinGold")
    inner_glow = make_crystal_pbr("ChestInnerGlow", (1.0, 0.80, 0.18), em_strength=2.2)
    cyan_gem = make_crystal_pbr("ChestLockDiamond", (0.20, 0.88, 1.0), em_strength=0.45)

    objs = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.04))
    base = bpy.context.active_object
    base.scale = (1.36, 0.92, 0.64)
    base.data.materials.append(sapphire)
    add_bevel(base, 0.065, 4)
    smooth(base)
    objs.append(base)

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

    bpy.ops.object.light_add(type="POINT", location=(0.0, -0.15, 0.56))
    chest_light = bpy.context.active_object
    chest_light.data.energy = 12.0
    chest_light.data.color = (1.0, 0.76, 0.20)
    chest_light.data.shadow_soft_size = 0.22
    objs.append(chest_light)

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

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.31))
    rim = bpy.context.active_object
    rim.scale = (1.42, 0.98, 0.11)
    rim.data.materials.append(gold)
    add_bevel(rim, 0.025, 3)
    smooth(rim)
    objs.append(rim)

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
        p.location.y -= 0.46
        p.location.z -= 0.40
        p.parent = lid_pivot
        objs.append(p)

    lid_pivot.rotation_euler = (math.radians(-26), 0.0, 0.0)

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

    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.25))
    chest_root = bpy.context.active_object
    chest_root.name = "PilotChestRoot"
    for o in objs:
        if o.parent is None:
            o.parent = chest_root
    chest_root.rotation_euler = (0.0, 0.0, math.radians(20))
    objs.append(chest_root)
    attach_col(objs, col)


def build_trophy_royal(col):
    gold = make_gold_pbr("TrophyRoyalGold")
    sapphire = make_ceramic_pbr("TrophySapphireBase", (0.07, 0.16, 0.42), roughness=0.22, metallic=0.14, coat=0.72, em_strength=0.04)
    cyan = make_crystal_pbr("TrophyStarGem", (1.0, 0.88, 0.25), em_strength=0.35)

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.25))
    root = bpy.context.active_object
    root.name = "TrophyRoot"

    # Sculpted lathe trophy chalice (pedestal stem -> flared waist -> deep bowl -> thick rim)
    profile = [
        (0.0, 0.0), (0.34, 0.0), (0.34, 0.07), (0.20, 0.14),
        (0.14, 0.26), (0.18, 0.34), (0.12, 0.42), (0.28, 0.56),
        (0.56, 0.86), (0.64, 1.18), (0.68, 1.32), (0.60, 1.34),
        (0.54, 1.24), (0.44, 0.88), (0.20, 0.64), (0.0, 0.60),
    ]
    cup = make_lathe("TrophyCup", profile, segs=44)
    cup.location.z = -0.34
    cup.data.materials.append(gold)
    smooth(cup)
    cup.parent = root
    objs.append(cup)

    # Two stepped dark-sapphire marble pedestal tiers
    for w, h, z in [(0.84, 0.22, -0.48), (0.68, 0.14, -0.34)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, z))
        plinth = bpy.context.active_object
        plinth.scale = (w, w * 0.82, h)
        plinth.data.materials.append(sapphire)
        add_bevel(plinth, 0.03, 3)
        smooth(plinth)
        plinth.parent = root
        objs.append(plinth)

    # Gold front nameplate on lower pedestal
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -0.35, -0.48))
    plate = bpy.context.active_object
    plate.scale = (0.44, 0.04, 0.11)
    plate.data.materials.append(gold)
    add_bevel(plate, 0.012, 2)
    smooth(plate)
    plate.parent = root
    objs.append(plate)

    # Dual S-curved tubular handles cleanly anchored into both cup rim and stem base
    for side in (-1, 1):
        pts = [
            (side * 0.54, 0.0, 0.86),
            (side * 0.88, 0.0, 0.94),
            (side * 0.94, 0.0, 0.64),
            (side * 0.68, 0.0, 0.28),
            (side * 0.22, 0.0, 0.14),
        ]
        handle = make_tube_curve(f"TrophyHandle_{side}", pts, radius=0.062, mat=gold)
        handle.parent = root
        objs.append(handle)

    # Relief golden star emblem on cup chest
    star = make_star_mesh("TrophyStar", outer_r=0.22, inner_r=0.095, depth=0.07, pts_count=5)
    star.location = (0.0, -0.56, 0.58)
    star.rotation_euler = (math.radians(-12), 0.0, 0.0)
    star.data.materials.append(cyan)
    add_bevel(star, 0.014, 2)
    smooth(star)
    star.parent = root
    objs.append(star)

    root.rotation_euler = (0.0, 0.0, math.radians(-14))
    objs.append(root)
    attach_col(objs, col)


def build_crown_royal(col):
    gold = make_gold_pbr("CrownRoyalGold")
    velvet = make_ceramic_pbr("CrownSapphireVelvet", (0.08, 0.17, 0.48), roughness=0.55, metallic=0.02, coat=0.15, em_strength=0.04, grain=0.06)
    cyan_gem = make_crystal_pbr("CrownGemCyan", (0.18, 0.86, 1.0), em_strength=0.32)
    cyan_top = make_crystal_pbr("CrownGemCyanTop", (0.50, 0.96, 1.0), em_strength=0.40)
    ruby_gem = make_crystal_pbr("CrownGemRuby", (0.98, 0.18, 0.35), em_strength=0.30)
    em_gem = make_crystal_pbr("CrownGemEmerald", (0.16, 0.88, 0.54), em_strength=0.30)

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.22))
    root = bpy.context.active_object
    root.name = "CrownRoot"

    # Plush sapphire velvet dome inside crown
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=0.62, location=(0.0, 0.0, 0.20))
    dome = bpy.context.active_object
    dome.scale = (1.0, 1.0, 0.72)
    dome.data.materials.append(velvet)
    smooth(dome)
    dome.parent = root
    objs.append(dome)

    # Thick gold base circlet band
    band = make_lathe("CrownBand", [(0.66, -0.05), (0.68, 0.0), (0.68, 0.22), (0.66, 0.27), (0.56, 0.25), (0.56, -0.02)], segs=44)
    band.data.materials.append(gold)
    smooth(band)
    band.parent = root
    objs.append(band)

    # 5 flared crown prongs with orb pearls locked accurately to prong tips
    n_prongs = 5
    for i in range(n_prongs):
        ang = math.radians(-90 + i * (360 / n_prongs))
        height = 0.60 if i == 0 else 0.48
        r_base = 0.62
        r_tip = 0.78
        base_pt = Vector((math.cos(ang) * r_base, math.sin(ang) * r_base, 0.20))
        tip_pt = Vector((math.cos(ang) * r_tip, math.sin(ang) * r_tip, 0.20 + height))
        mid_pt = (base_pt + tip_pt) * 0.5
        axis = tip_pt - base_pt

        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.16, radius2=0.055, depth=axis.length, location=mid_pt)
        pr = bpy.context.active_object
        pr.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
        pr.data.materials.append(gold)
        add_bevel(pr, 0.014, 2)
        smooth(pr)
        pr.parent = root
        objs.append(pr)

        orb_r = 0.095 if i == 0 else 0.08
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=orb_r, location=tip_pt)
        orb = bpy.context.active_object
        orb.data.materials.append(gold)
        smooth(orb)
        orb.parent = root
        objs.append(orb)

    # Front band jewels (central cyan diamond + flanking ruby & emerald gems)
    c_gem = make_faceted_gem("CrownHeroDiamond", cyan_gem, cyan_top, n=8, table_r=0.10, girdle_r=0.17, cz=0.0, z_stretch=1.18)
    c_gem.location = (0.0, -0.54, 0.11)
    c_gem.parent = root
    objs.append(c_gem)

    for side, gmat in [(-1, ruby_gem), (1, em_gem)]:
        ang = math.radians(-90 + side * 44)
        gx, gy = math.cos(ang) * 0.69, math.sin(ang) * 0.69
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.09, location=(gx, gy, 0.11))
        sg = bpy.context.active_object
        sg.scale = (0.85, 0.6, 1.1)
        sg.rotation_euler = (0.0, 0.0, math.radians(side * 44))
        sg.data.materials.append(gmat)
        smooth(sg)
        sg.parent = root
        objs.append(sg)

    root.rotation_euler = (math.radians(8), 0.0, math.radians(-12))
    objs.append(root)
    attach_col(objs, col)


def build_lucky_wheel(col):
    gold = make_gold_pbr("WheelRoyalGold")
    rim_navy = make_ceramic_pbr("WheelNavyRim", (0.06, 0.13, 0.34), roughness=0.24, metallic=0.16, coat=0.65, em_strength=0.03)
    diamond_core = make_crystal_pbr("WheelHubDiamond", (0.20, 0.88, 1.0), em_strength=0.35)
    diamond_top = make_crystal_pbr("WheelHubTable", (0.55, 0.96, 1.0), em_strength=0.42)
    pointer_ruby = make_crystal_pbr("WheelPointerRuby", (1.0, 0.25, 0.40), em_strength=0.35)

    slice_hexes = ["#38bdf8", "#fbbf24", "#fb7185", "#34d399", "#a78bfa", "#fb923c", "#2dd4bf", "#2563eb"]
    slice_mats = [make_ceramic_pbr(f"WheelSlice_{i}", hex_to_linear(hx), roughness=0.20, coat=0.72, em_strength=0.07) for i, hx in enumerate(slice_hexes)]

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.28))
    root = bpy.context.active_object
    root.name = "LuckyWheelRoot"

    # Build 8 distinct wedge disc slices around Y axis (facing -Y camera)
    bm = bmesh.new()
    n_slices = 8
    r_inner, r_outer = 0.18, 0.92
    y_front, y_back = -0.09, 0.09
    segs_per_slice = 5
    for s in range(n_slices):
        a0 = s * 2 * math.pi / n_slices
        a1 = (s + 1) * 2 * math.pi / n_slices
        f_verts, b_verts = [], []
        for k in range(segs_per_slice + 1):
            ang = a0 + (a1 - a0) * (k / segs_per_slice)
            f_verts.append(bm.verts.new((math.cos(ang) * r_outer, y_front, math.sin(ang) * r_outer)))
            b_verts.append(bm.verts.new((math.cos(ang) * r_outer, y_back, math.sin(ang) * r_outer)))
        fi0 = bm.verts.new((math.cos(a0) * r_inner, y_front, math.sin(a0) * r_inner))
        fi1 = bm.verts.new((math.cos(a1) * r_inner, y_front, math.sin(a1) * r_inner))
        face = bm.faces.new([fi0] + f_verts + [fi1])
        face.material_index = s
        bi0 = bm.verts.new((math.cos(a0) * r_inner, y_back, math.sin(a0) * r_inner))
        bi1 = bm.verts.new((math.cos(a1) * r_inner, y_back, math.sin(a1) * r_inner))
        face_b = bm.faces.new([bi1] + list(reversed(b_verts)) + [bi0])
        face_b.material_index = s

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    wmesh = bpy.data.meshes.new("WheelDiscMesh")
    bm.to_mesh(wmesh)
    bm.free()

    disc = bpy.data.objects.new("WheelDisc", wmesh)
    bpy.context.collection.objects.link(disc)
    for sm in slice_mats:
        disc.data.materials.append(sm)
    disc.parent = root
    objs.append(disc)

    # Outer gold torus rim + dark-sapphire backing cylinder
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.96, depth=0.14, location=(0.0, 0.04, 0.0))
    backing = bpy.context.active_object
    backing.rotation_euler = (math.radians(90), 0.0, 0.0)
    backing.data.materials.append(rim_navy)
    smooth(backing)
    backing.parent = root
    objs.append(backing)

    bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=16, major_radius=0.94, minor_radius=0.075, location=(0.0, -0.02, 0.0))
    rim_ring = bpy.context.active_object
    rim_ring.rotation_euler = (math.radians(90), 0.0, 0.0)
    rim_ring.data.materials.append(gold)
    smooth(rim_ring)
    rim_ring.parent = root
    objs.append(rim_ring)

    # 8 gold divider spokes + outer rim pegs
    for i in range(n_slices):
        ang = i * 2 * math.pi / n_slices
        px, pz = math.cos(ang) * 0.94, math.sin(ang) * 0.94
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.052, location=(px, -0.11, pz))
        peg = bpy.context.active_object
        peg.data.materials.append(gold)
        smooth(peg)
        peg.parent = root
        objs.append(peg)

    # Center satin-gold hub + faceted cyan diamond
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.25, depth=0.22, location=(0.0, -0.06, 0.0))
    hub = bpy.context.active_object
    hub.rotation_euler = (math.radians(90), 0.0, 0.0)
    hub.data.materials.append(gold)
    add_bevel(hub, 0.025, 3)
    smooth(hub)
    hub.parent = root
    objs.append(hub)

    hgem = make_faceted_gem("WheelCenterDiamond", diamond_core, diamond_top, n=8, table_r=0.09, girdle_r=0.16, cz=0.0, z_stretch=1.0)
    hgem.location = (0.0, -0.02, 0.0)
    hgem.parent = root
    objs.append(hgem)

    # Top gold pointer wedge
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.18, radius2=0.03, depth=0.34, location=(0.0, -0.14, 1.02))
    ptr = bpy.context.active_object
    ptr.rotation_euler = (math.radians(180), 0.0, math.radians(45))
    ptr.scale = (0.9, 0.45, 1.0)
    ptr.data.materials.append(gold)
    add_bevel(ptr, 0.015, 2)
    smooth(ptr)
    ptr.parent = root
    objs.append(ptr)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.065, location=(0.0, -0.18, 1.12))
    p_gem = bpy.context.active_object
    p_gem.data.materials.append(pointer_ruby)
    smooth(p_gem)
    p_gem.parent = root
    objs.append(p_gem)

    root.rotation_euler = (0.0, 0.0, math.radians(14))
    objs.append(root)
    attach_col(objs, col)


def build_piggy_bank(col):
    pink = make_ceramic_pbr("PiggyCoralRose", (0.98, 0.42, 0.56), roughness=0.20, metallic=0.04, coat=0.76, em_strength=0.05)
    snout_pink = make_ceramic_pbr("PiggySnoutLight", (1.0, 0.64, 0.72), roughness=0.22, coat=0.72, em_strength=0.05)
    navy_slot = make_ceramic_pbr("PiggyDarkSlot", (0.05, 0.08, 0.20), roughness=0.5, metallic=0.1, coat=0.2, em_strength=0.0)
    gold = make_gold_pbr("PiggyRoyalGold")

    objs = []
    bpy.ops.object.empty_add(location=(0.0, 0.0, 0.22))
    root = bpy.context.active_object
    root.name = "PiggyRoot"

    # Chubby ceramic pig torso facing -Y (front) slightly elongated along Y
    bpy.ops.mesh.primitive_uv_sphere_add(segments=44, ring_count=28, radius=0.74, location=(0.0, 0.0, 0.05))
    body = bpy.context.active_object
    body.scale = (0.94, 1.16, 0.88)
    body.data.materials.append(pink)
    smooth(body)
    body.parent = root
    objs.append(body)

    # Snout cylinder + twin nostrils + gold nose ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.28, depth=0.26, location=(0.0, -0.84, 0.0))
    snout = bpy.context.active_object
    snout.rotation_euler = (math.radians(90), 0.0, 0.0)
    snout.scale = (1.15, 0.85, 1.0)
    snout.data.materials.append(snout_pink)
    add_bevel(snout, 0.045, 3)
    smooth(snout)
    snout.parent = root
    objs.append(snout)

    for side in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.052, depth=0.05, location=(side * 0.11, -0.96, 0.02))
        nos = bpy.context.active_object
        nos.rotation_euler = (math.radians(90), 0.0, 0.0)
        nos.data.materials.append(navy_slot)
        smooth(nos)
        nos.parent = root
        objs.append(nos)

        # Glossy eyes
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.072, location=(side * 0.28, -0.71, 0.26))
        eye = bpy.context.active_object
        eye.data.materials.append(navy_slot)
        smooth(eye)
        eye.parent = root
        objs.append(eye)

        # Cute pointed ears
        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.18, radius2=0.03, depth=0.34, location=(side * 0.36, -0.44, 0.62))
        ear = bpy.context.active_object
        ear.rotation_euler = (math.radians(22), math.radians(side * 28), 0.0)
        ear.scale = (1.0, 0.55, 1.0)
        ear.data.materials.append(pink)
        add_bevel(ear, 0.02, 2)
        smooth(ear)
        ear.parent = root
        objs.append(ear)

    # Gold snout ring
    bpy.ops.mesh.primitive_torus_add(major_segments=28, minor_segments=12, major_radius=0.11, minor_radius=0.028, location=(0.0, -0.94, -0.16))
    ring = bpy.context.active_object
    ring.rotation_euler = (math.radians(15), 0.0, 0.0)
    ring.data.materials.append(gold)
    smooth(ring)
    ring.parent = root
    objs.append(ring)

    # 4 sturdy ceramic legs with satin-gold hoof bands
    for lx in (-0.34, 0.34):
        for ly in (-0.42, 0.42):
            bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.15, depth=0.36, location=(lx, ly, -0.48))
            leg = bpy.context.active_object
            leg.data.materials.append(pink)
            add_bevel(leg, 0.03, 2)
            smooth(leg)
            leg.parent = root
            objs.append(leg)

            bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.155, depth=0.08, location=(lx, ly, -0.63))
            hoof = bpy.context.active_object
            hoof.data.materials.append(gold)
            add_bevel(hoof, 0.015, 2)
            smooth(hoof)
            hoof.parent = root
            objs.append(hoof)

    # Coin slot bezel on back + giant shiny royal gold coin dropping into slot
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.04, 0.68))
    slot_bezel = bpy.context.active_object
    slot_bezel.scale = (0.14, 0.52, 0.06)
    slot_bezel.data.materials.append(gold)
    add_bevel(slot_bezel, 0.018, 2)
    smooth(slot_bezel)
    slot_bezel.parent = root
    objs.append(slot_bezel)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.30, depth=0.07, location=(0.0, 0.04, 0.92))
    coin = bpy.context.active_object
    coin.rotation_euler = (0.0, math.radians(90), 0.0)
    coin.data.materials.append(gold)
    add_bevel(coin, 0.018, 3)
    smooth(coin)
    coin.parent = root
    objs.append(coin)

    c_star = make_star_mesh("PiggyCoinStar", outer_r=0.14, inner_r=0.06, depth=0.095, pts_count=5)
    c_star.location = (0.0, 0.04, 0.92)
    c_star.rotation_euler = (0.0, 0.0, math.radians(-90))
    c_star.data.materials.append(gold)
    smooth(c_star)
    c_star.parent = root
    objs.append(c_star)

    root.rotation_euler = (0.0, 0.0, math.radians(32))
    objs.append(root)
    attach_col(objs, col)


# ==============================================================================
# RENDER ORCHESTRATOR
# ==============================================================================
def render_asset(col, filename, res, cam_type, cam_loc, target, ortho_scale=1.18):
    for c in bpy.data.collections:
        if c.name.startswith("AAA_"):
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
    size = os.path.getsize(out_path)
    print(f"Rendered {filename}: {size} bytes")
    return size


def main():
    clear_scene()
    setup_aaa_studio()

    render_queue = []

    def add_job(col_name, filename, res, cam_type, cam_loc, target, builder, ortho_scale=1.18):
        col = bpy.data.collections.new(f"AAA_{col_name}")
        bpy.context.scene.collection.children.link(col)
        builder(col)
        render_queue.append((col, filename, res, cam_type, cam_loc, target, ortho_scale))

    # 1. 7 Ceramic Block Tiles (256x256 Ortho)
    for cid, hex_c, emb in BLOCK_TILE_SPECS:
        add_job(
            f"Tile_{cid}", f"block-tile-{cid}.webp", 256, "ORTHO",
            (0.0, -4.0, 0.0), (0.0, 0.0, 0.0),
            lambda c, cid=cid, hx=hex_c, em=emb: build_block_tile(c, cid, hx, em),
            ortho_scale=1.18,
        )

    # 2. 3 Block Sets (512x512 Persp)
    for fname, var in [
        ("sample-block-set.webp", "default"),
        ("block-set-emerald.webp", "emerald"),
        ("block-set-gold.webp", "gold"),
    ]:
        add_job(
            f"BlockSet_{var}", fname, 512, "PERSP",
            (1.65, -4.45, 2.05), (0.0, 0.0, 0.14),
            lambda c, v=var: build_block_set(c, v),
        )

    # 3. 8 League Crests (512x512 Persp)
    for ckey in get_crest_specs().keys():
        cam_dist = -5.75 if ckey in ("crest-legend", "crest-emperor") else -5.25
        add_job(
            f"Crest_{ckey}", f"{ckey}.webp", 512, "PERSP",
            (0.0, cam_dist, 0.58), (0.0, 0.0, 0.34),
            lambda c, k=ckey: build_league_crest(c, k),
        )

    # 4. 3 Powerups (512x512 Persp)
    add_job("Powerup_Bomb", "powerup-bomb.webp", 512, "PERSP", (0.35, -4.75, 1.35), (0.08, 0.0, 0.32), build_powerup_bomb)
    add_job("Powerup_Ice", "powerup-ice.webp", 512, "PERSP", (0.35, -3.95, 1.05), (0.04, 0.0, 0.34), build_powerup_ice)
    add_job("Powerup_Prism", "powerup-prism.webp", 512, "PERSP", (0.32, -4.65, 1.18), (0.0, 0.0, 0.28), build_powerup_prism)

    # 5. 5 Main Reward & Progression Assets (512x512 Persp)
    add_job("Reward_Chest", "sample-chest.webp", 512, "PERSP", (0.28, -4.35, 1.38), (0.0, 0.0, 0.30), build_royal_chest)
    add_job("Reward_Trophy", "trophy-royal.webp", 512, "PERSP", (0.22, -5.05, 1.25), (0.0, 0.0, 0.38), build_trophy_royal)
    add_job("Reward_Crown", "crown-royal.webp", 512, "PERSP", (0.22, -4.55, 1.48), (0.0, 0.0, 0.34), build_crown_royal)
    add_job("Reward_Wheel", "lucky-wheel.webp", 512, "PERSP", (0.0, -5.05, 0.85), (0.0, 0.0, 0.30), build_lucky_wheel)
    add_job("Reward_Piggy", "piggy-bank.webp", 512, "PERSP", (1.25, -4.65, 1.25), (-0.05, 0.0, 0.30), build_piggy_bank)

    blend_path = os.path.join(ART_DIR, "kuboclash_aaa_assets.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved master .blend: {blend_path}")

    total_bytes = 0
    for col, fname, res, ctype, cloc, tgt, oscale in render_queue:
        total_bytes += render_asset(col, fname, res, ctype, cloc, tgt, ortho_scale=oscale)

    print(f"DONE: Rendered {len(render_queue)} WebP assets totaling {total_bytes} bytes.")


if __name__ == "__main__":
    main()
