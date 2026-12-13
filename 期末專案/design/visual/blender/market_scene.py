# 第六關「廟口市集」：中間是茶園的茶攤（櫃台、遮雨棚、燈籠串、價格板架），左邊農會攤（借款），右邊竹筍攤，後面是廟口。
# 茶包、顧客、價格板文字由遊戲程式產生。顧客沿著攤位前面的石板路（three.js z≈1.3）由右往左走。
# 座標：Blender (x, y, z) → three.js (x, z, -y)。
# 執行：blender -b --factory-startup -P market_scene.py -- <輸出資料夾>
import sys, os, math, random
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)
P = dict(ground="#6f9a7c", grass="#7ea585", mountain="#5f7f86", tree="#355e4f", trunk="#5a4a3c",
         stone="#b9b4a4", path="#d8d0bb", wood="#8a6b4f", beam="#5d4634", red="#c0392b", white="#efe9da",
         green="#3d8a5a", blue="#296ca3", tile2="#35e9d1", roof="#7a2f24", gold="#d9a441", cloth="#e8d9b5",
         bamboo="#b7a35a", jar="#7a5a3c")

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0])

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(6)
OBJS = []
def tag(o, key):
    OBJS.append((o, key)); return o
def prim(kind, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    fn = {"cube": bpy.ops.mesh.primitive_cube_add, "cyl": bpy.ops.mesh.primitive_cylinder_add,
          "cone": bpy.ops.mesh.primitive_cone_add, "ico": bpy.ops.mesh.primitive_ico_sphere_add,
          "uv": bpy.ops.mesh.primitive_uv_sphere_add, "plane": bpy.ops.mesh.primitive_plane_add}[kind]
    fn(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.scale = scale; return o
def box(x0, x1, y0, y1, z0, z1, key):
    return tag(prim("cube", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)), key)

# ---------- 地面 ----------
tag(prim("plane", (0, 0, -0.2), size=260), "ground")
tag(prim("cyl", (0, -1, -0.15), vertices=24, radius=12, depth=0.3), "stone")      # 廟埕
box(-11, 11, -1.9, -0.7, 0, .02, "path")                                          # 顧客走的石板路（three z 0.7~1.9）
for k in range(-10, 11, 2):
    box(k - .03, k + .03, -1.9, -0.7, .02, .025, "stone")
for (x, y, s) in [(-10.5, 2, 1.1), (-9.8, 6.5, 1.3), (10.2, 2.5, 1.0), (9.6, 7.0, 1.2), (-12, -4, 1.0), (12, -3.5, 1.1)]:
    tag(prim("cyl", (x, y, .4 * s), vertices=6, radius=.16 * s, depth=.8 * s), "trunk")
    tag(prim("cone", (x, y, 1.5 * s), vertices=7, radius1=.95 * s, depth=1.9 * s), "tree")
    tag(prim("cone", (x, y, 2.4 * s), vertices=7, radius1=.7 * s, depth=1.4 * s), "tree")
for (x, y, r, h) in [(-30, 45, 22, 14), (5, 60, 30, 20), (38, 48, 24, 12), (-55, 70, 30, 18), (60, 75, 30, 22)]:
    tag(prim("cone", (x, y, h / 2 - 1), vertices=8, radius1=r, depth=h), "mountain")

# ---------- 廟口（背景）----------
box(-5.5, 5.5, 8.5, 10.5, 0, .35, "stone")                                        # 台基
for x in (-3.6, -1.2, 1.2, 3.6):
    tag(prim("cyl", (x, 8.9, 1.7), vertices=10, radius=.22, depth=3.4), "red")
box(-4.6, 4.6, 8.6, 10.4, 3.4, 3.7, "beam")
tag(prim("cube", (0, 9.5, 4.3), (5.4, 1.5, .55), rot=(0, 0, 0)), "roof")
box(-5.8, 5.8, 8.2, 10.8, 3.75, 3.95, "roof")
for x in (-5.6, 5.6):                                                              # 翹脊
    tag(prim("cone", (x, 9.5, 4.95), (1, 1, 1), rot=(0, math.radians(90 if x > 0 else -90), 0), vertices=6, radius1=.25, depth=1.1), "roof")
box(-1.3, 1.3, 8.85, 8.95, 2.6, 3.2, "gold")                                       # 匾額
box(-5.5, 5.5, 10.3, 10.5, .35, 3.4, "white")

# ---------- 茶攤（中間）----------
# 櫃台：three x -2.2~2.2、z -0.7~0.1、檯面 y=1.0
box(-2.2, 2.2, -0.1, 0.7, 0, .92, "wood")
box(-2.3, 2.3, -0.2, 0.8, .92, 1.0, "beam")
box(-2.2, 2.2, -0.12, -0.1, .15, .8, "cloth")                                      # 櫃台前的布
for x in (-1.5, 0, 1.5):
    box(x - .45, x + .45, -0.14, -0.12, .3, .65, "green")                          # 布上的綠色茶葉圖案
# 後面的茶罐架
box(-2.0, 2.0, 1.5, 1.9, 0, .05, "wood")
for z in (.7, 1.35):
    box(-2.0, 2.0, 1.5, 1.9, z - .04, z, "wood")
for x in (-2.0, 2.0):
    box(x - .05, x + .05, 1.5, 1.9, 0, 1.8, "wood")
for z in (.05, .7):
    for k in range(6):
        x = -1.65 + k * .66
        tag(prim("cyl", (x, 1.7, z + .22), vertices=10, radius=.17, depth=.44), "jar" if k % 2 else "red")
# 柱子與遮雨棚（紅白條紋，往前斜）
for x in (-2.4, 2.4):
    for y in (-0.3, 2.0):
        box(x - .06, x + .06, y - .06, y + .06, 0, 2.7 if y > 1 else 2.4, "beam")
ang = math.atan2(.35, 2.6)
for i in range(8):
    x0 = -2.6 + i * .65
    o = prim("cube", (x0 + .325, 0.85, 2.58), (.325, 1.38, .03), rot=(ang, 0, 0))
    tag(o, "red" if i % 2 == 0 else "white")
for i in range(8):                                                                 # 棚子前緣的垂片
    x0 = -2.6 + i * .65
    box(x0, x0 + .65, -0.58, -0.54, 2.2, 2.4, "red" if i % 2 == 0 else "white")
# 燈籠串
for k in range(7):
    x = -2.1 + k * .7
    tag(prim("uv", (x, -0.62, 2.05), (1, 1, 1.2), segments=10, ring_count=6, radius=.13), "red")
    box(x - .008, x + .008, -0.63, -0.61, 2.18, 2.3, "beam")
# 價格板架（看板文字由程式畫）：three x 3.1、z 0.25
box(3.05, 3.15, -0.3, -0.2, 0, 2.3, "beam")
box(2.45, 3.75, -0.28, -0.22, 1.1, 2.25, "wood")
box(2.5, 3.7, -0.3, -0.27, 1.15, 2.2, "cloth")

# ---------- 農會攤（左）----------
LX = -6.3
box(LX - 1.3, LX + 1.3, 0.2, 0.9, 0, .9, "blue")
box(LX - 1.4, LX + 1.4, 0.1, 1.0, .9, .97, "white")
for x in (LX - 1.5, LX + 1.5):
    for y in (0, 2.0):
        box(x - .05, x + .05, y - .05, y + .05, 0, 2.5, "beam")
box(LX - 1.7, LX + 1.7, -0.4, 2.3, 2.5, 2.6, "blue")
box(LX - .9, LX + .9, -0.03, 0.0, 2.0, 2.45, "white")                              # 招牌底（字由程式畫）
tag(prim("cube", (LX + .7, 0.55, 1.12), (.22, .16, .15)), "gold")                  # 錢箱

# ---------- 竹筍攤（右，干擾）----------
RX = 6.4
box(RX - 1.2, RX + 1.2, 0.2, 0.9, 0, .85, "wood")
for x in (RX - 1.4, RX + 1.4):
    for y in (0, 2.0):
        box(x - .05, x + .05, y - .05, y + .05, 0, 2.4, "beam")
box(RX - 1.6, RX + 1.6, -0.4, 2.3, 2.4, 2.5, "green")
for k in range(9):
    tag(prim("cone", (RX - 1.0 + (k % 5) * .5, 0.4 + (k // 5) * .3, .98), (1, 1, 1), vertices=6, radius1=.1, depth=.3), "bamboo")

# ---------- 同材質合併後輸出 ----------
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
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "market_env.glb"), export_format="GLB", export_yup=True, export_apply=True)
print("EXPORTED")
