# 第二關「新田雨後觀察」靜態環境：原田（平台）、新坡田（斜面）、雨量站平台、導水管、小路、樹。
# 田面、茶樹、水柱、差距尺、雨與逕流由遊戲程式產生。
# 執行：blender -b --factory-startup -P slope_scene.py -- <輸出資料夾>
import sys, os, math, random
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)
P = dict(grass="#6f9a7c", grass2="#8fae86", soil="#6b5444", soil_side="#8a6e58", stone="#a8a89a",
         wood="#7d6650", metal="#296ca3", straw="#c9ae6a", path="#c8c2a8", mountain="#5f7f86",
         tree="#355e4f", trunk="#5a4a3c", ground="#6f9a7c")

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(11)
OBJS = []
def tag(o, key):
    OBJS.append((o, key)); return o
def prim(kind, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    fn = {"cube": bpy.ops.mesh.primitive_cube_add, "cyl": bpy.ops.mesh.primitive_cylinder_add,
          "cone": bpy.ops.mesh.primitive_cone_add, "ico": bpy.ops.mesh.primitive_ico_sphere_add,
          "plane": bpy.ops.mesh.primitive_plane_add}[kind]
    fn(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.scale = scale; return o
def box(x0, x1, y0, y1, z0, z1):
    return prim("cube", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2))
def mesh(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o
def rod(a, b, r, key):
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    o = prim("cyl", ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), vertices=6, radius=r, depth=L)
    o.rotation_mode = "QUATERNION"
    from mathutils import Vector
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((dx, dy, dz)).normalized())
    return tag(o, key)

# 地面與背山
tag(prim("cyl", (0, 0, -0.15), vertices=16, radius=9.5, depth=0.3), "grass")
tag(prim("plane", (0, 0, -0.03), size=260), "ground")
tag(prim("ico", (0, 6.6, -0.4), (1.0, 0.45, 0.36), subdivisions=2, radius=8), "grass2")

# 原田：石砌平台（頂面 z=0.5）
tag(box(-5.4, -1.2, -0.6, 2.8, 0, 0.5), "stone")
# 新田：剛開墾的斜坡（前低後高），楔形土塊
x0, x1, y0, y1 = 1.2, 5.4, -0.6, 2.8
tag(mesh("newfield", [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0), (x0, y0, .05), (x1, y0, .05), (x1, y1, 1.2), (x0, y1, 1.2)],
         [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), "soil_side")

# 土壤水分計（田邊木樁＋藍色感測頭）
for x in (-3.3, 3.3):
    tag(box(x - .06, x + .06, -0.95, -0.83, 0, 0.75), "wood")
    tag(prim("ico", (x, -0.89, 0.8), subdivisions=1, radius=0.1), "metal")

# 雨量站平台與導水管
tag(box(-1.15, 1.15, -3.0, -1.8, 0, 0.15), "stone")
rod((-3.3, -0.85, 0.35), (-0.55, -2.35, 0.2), 0.06, "metal")
rod((3.3, -0.85, 0.1), (0.55, -2.35, 0.2), 0.06, "metal")
# 雨量站牌子（在小路旁，不擋田和水柱）
tag(box(-2.24, -2.16, -4.64, -4.56, 0, 1.0), "wood")
tag(box(-2.7, -1.7, -4.66, -4.54, 0.7, 1.15), "straw")

# 小路：從前方走到雨量站
pts = []
for k in range(13):
    t = k / 12
    pts.append(((1 - t) ** 2 * 2.5 + 2 * (1 - t) * t * -1.5 + t * t * 0.0, (1 - t) ** 2 * -9.2 + 2 * (1 - t) * t * -6.0 + t * t * -3.1))
verts, faces = [], []
for k, (x, y) in enumerate(pts):
    nx, ny = (pts[k + 1][0] - x, pts[k + 1][1] - y) if k < len(pts) - 1 else (x - pts[k - 1][0], y - pts[k - 1][1])
    L = math.hypot(nx, ny); px, py = -ny / L * .65, nx / L * .65
    verts += [(x + px, y + py, .02), (x - px, y - py, .02)]
    if k: a = 2 * k; faces.append((a - 2, a - 1, a + 1, a))
tag(mesh("path", verts, faces), "path")

# 樹與岩石
for (x, y, s) in [(-7.6, -2.6, 1.0), (-7.8, 2.5, 1.2), (7.8, -3, .9), (7.2, 5, 1.2), (-5.2, 6.8, 1.1), (4.6, 7.6, 1.0),
                  (-6.5, -6, .9), (6.4, -6.2, 1.0), (-2.8, 8.0, 1.2), (2.2, 8.2, 1.0)]:
    tag(prim("cyl", (x, y, .4 * s), vertices=6, radius=.15 * s, depth=.8 * s), "trunk")
    tag(prim("cone", (x, y, 1.5 * s), vertices=7, radius1=.9 * s, depth=1.8 * s), "tree")
    tag(prim("cone", (x, y, 2.3 * s), vertices=7, radius1=.65 * s, depth=1.3 * s), "tree")
for (x, y, s) in [(-3, -4.5, .4), (6.0, -1.2, .5), (-6.8, 0.8, .35), (2.6, -5.5, .3)]:
    tag(prim("ico", (x, y, .1), (s, s * .8, s * .6), subdivisions=1, radius=1), "stone")
# 遠山
for (x, y, r, h) in [(-30, 45, 22, 14), (5, 60, 30, 20), (38, 48, 24, 12), (-55, 70, 30, 18), (60, 75, 30, 22)]:
    tag(prim("cone", (x, y, h / 2 - 1), vertices=8, radius1=r, depth=h), "mountain")

# 同材質合併後輸出
by_key = {}
for o, key in OBJS:
    if key not in by_key:
        m = bpy.data.materials.new("env_" + key); m.use_nodes = True
        p = m.node_tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value = lin(P[key]); p.inputs["Roughness"].default_value = .95
        by_key[key] = (m, [])
    o.data.materials.clear(); o.data.materials.append(by_key[key][0]); by_key[key][1].append(o)
for key, (m, objs) in by_key.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = "env_" + key
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "slope_env.glb"), export_format="GLB", export_yup=True, export_apply=True)
print("EXPORTED")
