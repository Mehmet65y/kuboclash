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
    """Unified KuboClash 135-deg top-left studio camera, lighting, and WebP RGBA settings."""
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

    # Unified 135-degree top-left key light + sapphire fill + warm rim
    add_area("KeyLight_135", (-2.2, -2.6, 3.3), 210, 2.2, (1.0, 0.97, 0.90))
    add_area("FillLight_Sapphire", (2.4, -2.4, 1.2), 95, 3.0, (0.55, 0.78, 1.0))
    add_area("RimLight", (0.4, 2.6, 2.5), 180, 1.9, (1.0, 0.92, 0.72))


def make_ceramic_mat(name, rgb, roughness=0.30, metallic=0.06, coat=0.38, em_strength=0.08):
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


def make_gold_mat(name="SatinGold"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    bsdf.inputs["Base Color"].default_value = (1.0, 0.75, 0.12, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.62
    bsdf.inputs["Roughness"].default_value = 0.20
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.5
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (0.45, 0.24, 0.02, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.12
    return mat


def add_bevel(obj, width=0.04, segments=3):
    m = obj.modifiers.new(name="Bevel", type="BEVEL")
    m.width = width
    m.segments = segments


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def move_to_collection(objs, col):
    for obj in objs:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)


def build_sample_block_set(col):
    """1 Block Set: 3-cube Toy-Crafted Ceramic cluster with colorblind micro-emblems."""
    sky = make_ceramic_mat("CeramicSky", (0.22, 0.74, 0.97))
    amber = make_ceramic_mat("CeramicAmber", (0.98, 0.75, 0.14))
    rose = make_ceramic_mat("CeramicRose", (0.98, 0.44, 0.52))
    emblem_mat = make_ceramic_mat("EmblemCream", (0.94, 0.97, 1.0), roughness=0.22, coat=0.5, em_strength=0.18)

    created = []
    specs = [
        ((-0.42, 0.0, 0.64), sky, "dot"),
        ((-0.42, 0.0, -0.04), amber, "bar"),
        ((0.26, 0.0, -0.04), rose, "diamond"),
    ]
    for loc, mat, kind in specs:
        bpy.ops.mesh.primitive_cube_add(size=0.62, location=loc)
        cube = bpy.context.active_object
        cube.data.materials.append(mat)
        add_bevel(cube, 0.06, 3)
        smooth(cube)
        created.append(cube)

        # Raised colorblind micro-emblem on front face (-Y) for crisp readability at small sizes
        ex, ey, ez = loc[0], loc[1] - 0.30, loc[2]
        if kind == "dot":
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.11, depth=0.06, location=(ex, ey, ez))
            em = bpy.context.active_object
            em.rotation_euler = (math.radians(90), 0, 0)
        elif kind == "bar":
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ex, ey, ez))
            em = bpy.context.active_object
            em.scale = (0.28, 0.06, 0.09)
            add_bevel(em, 0.015, 2)
        else:
            bpy.ops.mesh.primitive_cube_add(size=0.19, location=(ex, ey, ez))
            em = bpy.context.active_object
            em.scale = (1.0, 0.32, 1.0)
            em.rotation_euler = (0, math.radians(45), 0)
            add_bevel(em, 0.015, 2)
        em.data.materials.append(emblem_mat)
        smooth(em)
        created.append(em)

    bpy.ops.object.empty_add(location=(0, 0, 0.28))
    root = bpy.context.active_object
    root.name = "SampleBlockSetRoot"
    for o in created:
        o.parent = root
    root.rotation_euler = (math.radians(10), math.radians(-10), math.radians(14))
    created.append(root)
    move_to_collection(created, col)


def build_sample_chest(col):
    """1 Chest: Original KuboClash Royal Sapphire Ceramic Chest."""
    sapphire_wood = make_ceramic_mat("ChestSapphire", (0.11, 0.28, 0.68), roughness=0.28, coat=0.45, em_strength=0.04)
    gold = make_gold_mat("ChestSatinGold")
    cyan_gem = make_ceramic_mat("ChestCyanGem", (0.22, 0.85, 1.0), roughness=0.10, metallic=0.2, coat=0.9, em_strength=0.35)

    created = []
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.04))
    base = bpy.context.active_object
    base.scale = (1.32, 0.90, 0.64)
    base.data.materials.append(sapphire_wood)
    add_bevel(base, 0.06, 3)
    smooth(base)
    created.append(base)

    for x in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 0, 0.04))
        b = bpy.context.active_object
        b.scale = (0.15, 0.95, 0.68)
        b.data.materials.append(gold)
        add_bevel(b, 0.025, 2)
        smooth(b)
        created.append(b)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.34))
    rim = bpy.context.active_object
    rim.scale = (1.38, 0.96, 0.11)
    rim.data.materials.append(gold)
    add_bevel(rim, 0.025, 2)
    smooth(rim)
    created.append(rim)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.45, depth=1.32, location=(0, 0.02, 0.40))
    lid = bpy.context.active_object
    lid.rotation_euler = (0, math.radians(90), 0)
    lid.scale = (0.72, 1.0, 1.0)
    lid.data.materials.append(sapphire_wood)
    add_bevel(lid, 0.04, 3)
    smooth(lid)
    created.append(lid)

    for x in (-0.42, 0.42):
        bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.475, depth=0.15, location=(x, 0.02, 0.40))
        lb = bpy.context.active_object
        lb.rotation_euler = (0, math.radians(90), 0)
        lb.scale = (0.74, 1.0, 1.0)
        lb.data.materials.append(gold)
        smooth(lb)
        created.append(lb)

    # KuboClash signature beveled cube clasp
    bpy.ops.mesh.primitive_cube_add(size=0.28, location=(0, -0.49, 0.28))
    clasp = bpy.context.active_object
    clasp.scale = (1.0, 0.35, 1.05)
    clasp.data.materials.append(gold)
    add_bevel(clasp, 0.03, 3)
    smooth(clasp)
    created.append(clasp)

    bpy.ops.mesh.primitive_cube_add(size=0.13, location=(0, -0.55, 0.28))
    gem = bpy.context.active_object
    gem.scale = (1.0, 0.45, 1.0)
    gem.rotation_euler = (0, math.radians(45), 0)
    gem.data.materials.append(cyan_gem)
    add_bevel(gem, 0.015, 2)
    created.append(gem)

    bpy.ops.object.empty_add(location=(0, 0, 0.25))
    root = bpy.context.active_object
    root.name = "SampleChestRoot"
    for o in created:
        o.parent = root
    root.rotation_euler = (0, 0, math.radians(22))
    created.append(root)
    move_to_collection(created, col)


def build_sample_league_crest(col):
    """1 League Crest: Original KuboClash Diamond/Master Shield Crest."""
    stone = make_ceramic_mat("CrestStone", (0.09, 0.16, 0.38), roughness=0.32, metallic=0.12, coat=0.45, em_strength=0.04)
    gold = make_gold_mat("CrestGold")
    diamond = make_ceramic_mat("CrestDiamond", (0.22, 0.85, 1.0), roughness=0.08, metallic=0.22, coat=0.95, em_strength=0.38)

    created = []
    # Shield body via bmesh
    def make_shield_mesh(name, scale_xy, depth):
        bm = bmesh.new()
        pts = [
            (-0.66, 0.56),
            (0.0, 0.72),
            (0.66, 0.56),
            (0.62, -0.10),
            (0.36, -0.54),
            (0.0, -0.78),
            (-0.36, -0.54),
            (-0.62, -0.10),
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

    rim = make_shield_mesh("CrestGoldRim", 1.0, 0.16)
    rim.data.materials.append(gold)
    add_bevel(rim, 0.03, 2)
    smooth(rim)
    created.append(rim)

    core = make_shield_mesh("CrestStoneCore", 0.84, 0.22)
    core.data.materials.append(stone)
    add_bevel(core, 0.025, 2)
    smooth(core)
    created.append(core)

    # Center faceted diamond emblem
    bpy.ops.mesh.primitive_cube_add(size=0.46, location=(0, -0.14, 0.34))
    gem = bpy.context.active_object
    gem.scale = (1.0, 0.36, 1.15)
    gem.rotation_euler = (0, math.radians(45), 0)
    gem.data.materials.append(diamond)
    add_bevel(gem, 0.03, 2)
    created.append(gem)

    move_to_collection(created, col)


def render_collection(col, filename):
    for c in bpy.data.collections:
        if c.name.startswith("Sample_"):
            c.hide_render = (c != col)
            c.hide_viewport = (c != col)
    out_path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {out_path} ({os.path.getsize(out_path)} bytes)")


def main():
    clear_scene()
    setup_unified_studio()

    col_blocks = bpy.data.collections.new("Sample_BlockSet")
    col_chest = bpy.data.collections.new("Sample_Chest")
    col_crest = bpy.data.collections.new("Sample_LeagueCrest")
    bpy.context.scene.collection.children.link(col_blocks)
    bpy.context.scene.collection.children.link(col_chest)
    bpy.context.scene.collection.children.link(col_crest)

    build_sample_block_set(col_blocks)
    build_sample_chest(col_chest)
    build_sample_league_crest(col_crest)

    blend_path = os.path.join(ART_DIR, "kuboclash_sample_studio.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved .blend source: {blend_path}")

    render_collection(col_blocks, "sample-block-set.webp")
    render_collection(col_chest, "sample-chest.webp")
    render_collection(col_crest, "sample-league-crest.webp")


if __name__ == "__main__":
    main()
