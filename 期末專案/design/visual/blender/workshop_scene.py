# 第三到五關共用的室內場景「茶山製茶坊」：左邊烘茶區（烘架、炒茶灶），右邊包裝區（包裝桌、紙盒架）。
# 托盤、茶包、透明盒、秤、儀表等會變動的東西由遊戲程式產生。
# 開放式前牆、矮側牆的「剖面模型」風格，讓鏡頭看得到室內。
# 執行：blender -b --factory-startup -P workshop_scene.py -- <輸出資料夾>
import sys, os, math, random
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)
P = dict(grass="#6f9a7c", ground="#6f9a7c", mountain="#5f7f86", tree="#355e4f", trunk="#5a4a3c",
         floor="#b08c63", plank="#9c7a55", wall="#e8e2d0", beam="#5d4634", wood="#8a6b4f", glass="#bcd7e6",
         brick="#9c5a44", wok="#33302c", straw="#c9ae6a", carton="#c8a678", red="#c0392b", tile="#296ca3",
         tile2="#35e9d1", stone="#a8a89a")

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(5)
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

# ---------- 屋外 ----------
tag(prim("plane", (0, 0, -0.2), size=260), "ground")
tag(prim("cyl", (0, 0.5, -0.35), vertices=20, radius=11.5, depth=0.3), "grass")
for (x, y, s) in [(-10.5, -3, 1.1), (-10.8, 3.5, 1.3), (10.6, -2.5, 1.0), (10.4, 4.0, 1.2), (-6, 8.5, 1.3), (5.5, 8.8, 1.1), (0, 9.5, 1.4)]:
    tag(prim("cyl", (x, y, .4 * s), vertices=6, radius=.16 * s, depth=.8 * s), "trunk")
    tag(prim("cone", (x, y, 1.5 * s), vertices=7, radius1=.95 * s, depth=1.9 * s), "tree")
    tag(prim("cone", (x, y, 2.4 * s), vertices=7, radius1=.7 * s, depth=1.4 * s), "tree")
for (x, y, r, h) in [(-30, 45, 22, 14), (5, 60, 30, 20), (38, 48, 24, 12), (-55, 70, 30, 18), (60, 75, 30, 22)]:
    tag(prim("cone", (x, y, h / 2 - 1), vertices=8, radius1=r, depth=h), "mountain")

# ---------- 地板與牆 ----------
X0, X1, Y0, Y1 = -8.0, 8.0, -4.2, 5.0
box(X0 - .3, X1 + .3, Y0 - .3, Y1 + .3, -.35, 0, "stone")                 # 地基
box(X0, X1, Y0, Y1, -.02, 0, "floor")
for k in range(-7, 8, 2):                                                  # 木地板條紋
    box(k - .02, k + .02, Y0, Y1, 0, .004, "plank")
box(X0, X1, Y1, Y1 + .3, 0, 3.3, "wall")                                   # 後牆
box(X0 - .3, X0, Y0, Y1 + .3, 0, 1.3, "wall")                              # 矮側牆
box(X1, X1 + .3, Y0, Y1 + .3, 0, 1.3, "wall")
box(X0, X1, Y1 - .02, Y1, 0, .55, "tile")                                  # 台式花磚腰帶
for k in range(-15, 16, 2):
    box(k * .5 - .08, k * .5 + .08, Y1 - .03, Y1 - .01, .12, .43, "tile2")
for x in (X0 - .15, X1 + .15):                                              # 柱子與樑
    for y in (Y0, Y1 + .15):
        box(x - .15, x + .15, y - .15, y + .15, 0, 3.5, "beam")
box(X0 - .3, X1 + .3, Y1, Y1 + .3, 3.3, 3.55, "beam")
for x in (-6.2, -2.3, 2.3, 6.2):                                            # 後牆窗戶
    box(x - .8, x + .8, Y1 - .05, Y1 + .01, 1.55, 2.75, "beam")
    box(x - .7, x + .7, Y1 - .07, Y1 - .04, 1.62, 2.68, "glass")
    box(x - .02, x + .02, Y1 - .09, Y1 - .05, 1.62, 2.68, "beam")
for x in (-1.0, 1.0, 7.2):                                                   # 紅燈籠（避開烘架之間的通風機位置）
    tag(prim("uv", (x, Y1 - .45, 3.0), (1, 1, 1.15), segments=12, ring_count=8, radius=.22), "red")
    box(x - .01, x + .01, Y1 - .46, Y1 - .44, 3.25, 3.5, "beam")

# ---------- 烘茶區（左） ----------
# 兩座烘架，各 5 層，托盤由程式放上去
for cx in (-5.6, -3.0):
    w, y0, y1 = 1.0, 3.7, 4.7
    for dx in (-w, w):
        for y in (y0, y1):
            box(cx + dx - .05, cx + dx + .05, y - .05, y + .05, 0, 2.3, "wood")
    for z in (.35, .75, 1.15, 1.55, 1.95):
        box(cx - w, cx + w, y0, y1, z - .03, z, "wood")
    box(cx - w - .05, cx + w + .05, y0 - .05, y1 + .05, 2.3, 2.38, "wood")
# 炒茶灶與鍋
box(-7.7, -6.3, .3, 1.7, 0, .85, "brick")
tag(prim("uv", (-7.0, 1.0, .88), (1, 1, .38), segments=16, ring_count=8, radius=.55), "wok")
box(-7.6, -7.3, 1.35, 1.65, .85, 2.0, "brick")                             # 煙囪
# 茶菁竹簍
for (x, y) in [(-1.6, 1.6), (-1.0, 2.2), (-2.0, 2.4)]:
    tag(prim("cyl", (x, y, .28), vertices=10, radius=.32, depth=.56), "straw")

# ---------- 包裝區（右） ----------
TX0, TX1, TY0, TY1, TZ = 1.6, 6.8, .4, 2.8, .95
box(TX0, TX1, TY0, TY1, TZ - .1, TZ, "wood")                              # 桌面
for x in (TX0 + .15, TX1 - .15):
    for y in (TY0 + .15, TY1 - .15):
        box(x - .07, x + .07, y - .07, y + .07, 0, TZ - .1, "beam")
# 紙盒架
box(2.0, 6.6, 4.3, 4.9, 0, .06, "wood")
for z in (.9, 1.8):
    box(2.0, 6.6, 4.3, 4.9, z - .05, z, "wood")
for x in (2.0, 6.6):
    box(x - .05, x + .05, 4.3, 4.9, 0, 2.2, "wood")
for z in (.06, .9, 1.8):
    for k in range(5):
        x = 2.4 + k * .9
        box(x - .32, x + .32, 4.4, 4.8, z, z + .38 + random.random() * .12, "carton")

# 門口踏墊
box(-.9, .9, -4.1, -3.3, 0, .015, "red")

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
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "workshop_env.glb"), export_format="GLB", export_yup=True, export_apply=True)
print("EXPORTED")
