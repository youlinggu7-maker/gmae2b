# 第八關「東方美人茶」：左邊氣象站，中間兩塊茶園（甲＝乾熱、乙＝濕熱），右邊製茶坊（萎凋架、紀錄板）。
# 小綠葉蟬、讀數看板文字、風扇、茶葉顏色變化由遊戲程式產生。小茶農沿著前面的小路（three.js z≈1.0）走。
# 座標：Blender (x, y, z) → three.js (x, z, -y)。
# 執行：blender -b --factory-startup -P beauty_scene.py -- <輸出資料夾>
import sys, os, math, random
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)
P = dict(ground="#6f9a7c", grass="#7ea585", mountain="#5f7f86", tree="#355e4f", trunk="#5a4a3c",
         stone="#b9b4a4", path="#d8d0bb", wood="#8a6b4f", beam="#5d4634", white="#efe9da",
         bush="#3d8a5a", bush2="#4f9a62", drysoil="#c9a66b", wetsoil="#6b5a45", metal="#9aa7ad",
         blue="#296ca3", roof="#5a4a3c", bamboo="#c9b27a", board="#e8d9b5", red="#c0392b", gold="#d9a441")

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0])

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(8)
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

# ---------- 地面、山、樹 ----------
tag(prim("plane", (0, 0, -0.02), size=260), "ground")
box(-10, 10, -1.5, -0.6, 0, .02, "path")                                  # 前面的小路（three z 0.6~1.5）
for (x, y, s) in [(-9.5, 3, 1.1), (-9, 7, 1.3), (9.6, 3.5, 1.0), (9, 7.5, 1.2), (-3.5, 6.5, 1.0), (3.8, 6.8, 1.1)]:
    tag(prim("cyl", (x, y, .4 * s), vertices=6, radius=.16 * s, depth=.8 * s), "trunk")
    tag(prim("cone", (x, y, 1.5 * s), vertices=7, radius1=.95 * s, depth=1.9 * s), "tree")
    tag(prim("cone", (x, y, 2.4 * s), vertices=7, radius1=.7 * s, depth=1.4 * s), "tree")
for (x, y, r, h) in [(-30, 45, 22, 16), (5, 58, 30, 22), (38, 48, 24, 14), (-55, 70, 30, 18), (60, 75, 30, 24)]:
    tag(prim("cone", (x, y, h / 2 - 1), vertices=8, radius1=r, depth=h), "mountain")

# ---------- 氣象站（左，three x≈-6.2）----------
SX = -6.2
box(SX - 1.6, SX + 1.6, -0.4, 2.2, 0, .03, "grass")
for x in (SX - 1.6, SX + 1.6):                                              # 矮圍籬
    box(x - .03, x + .03, -0.4, 2.2, 0, .45, "white")
box(SX - 1.6, SX + 1.6, 2.17, 2.23, 0, .45, "white")
for y in (-0.4, 2.2):
    box(SX - 1.6, SX + 1.6, y - .02, y + .02, .35, .4, "white")
# 百葉箱
for dx in (-.25, .25):
    for dy in (-.2, .2):
        box(SX - .5 + dx - .03, SX - .5 + dx + .03, 1.2 + dy - .03, 1.2 + dy + .03, 0, 1.1, "white")
box(SX - .85, SX - .15, .9, 1.5, 1.1, 1.75, "white")
tag(prim("cube", (SX - .5, 1.2, 1.82), (.42, .36, .06), rot=(math.radians(8), 0, 0)), "white")
for k in range(5):                                                         # 百葉
    box(SX - .84, SX - .16, .88, .9, 1.15 + k * .12, 1.2 + k * .12, "metal")
# 風速計
box(SX + .8 - .04, SX + .8 + .04, 1.5 - .04, 1.5 + .04, 0, 3.0, "metal")
for a in range(3):
    ang = a * 2 * math.pi / 3
    x, y = SX + .8 + .35 * math.cos(ang), 1.5 + .35 * math.sin(ang)
    tag(prim("cyl", ((SX + .8 + x) / 2, (1.5 + y) / 2, 3.0), (1, 1, 1), rot=(0, math.radians(90), ang), vertices=6, radius=.015, depth=.35), "metal")
    tag(prim("uv", (x, y, 3.0), segments=8, ring_count=5, radius=.08), "blue")
tag(prim("cone", (SX + .8, 1.5, 2.6), (1, 1, 1), rot=(0, math.radians(90), 0), vertices=4, radius1=.12, depth=.4), "red")   # 風向標
# 雨量筒
tag(prim("cyl", (SX + .5, 0.3, .3), vertices=14, radius=.13, depth=.6), "metal")
# 兩塊讀數看板（文字由程式畫）：three x SX-0.85 與 SX+0.85、z 0.25
for bx in (SX - .85, SX + .85):
    box(bx - .03, bx + .03, -0.28, -0.22, 0, 1.4, "beam")
    box(bx - .7, bx + .7, -0.3, -0.24, 1.4, 2.5, "wood")
    box(bx - .65, bx + .65, -0.32, -0.29, 1.45, 2.45, "board")

# ---------- 兩塊茶園（中間）：甲 three x -3.4~-0.4（乾熱），乙 0.4~3.4（濕熱）----------
for (x0, x1, soil) in [(-3.4, -0.4, "drysoil"), (0.4, 3.4, "wetsoil")]:
    box(x0, x1, -0.3, 3.4, 0, .06, soil)
    for row, y in enumerate((0.4, 1.4, 2.4)):
        for k in range(5):
            x = x0 + .35 + k * .6 + (.15 if row % 2 else 0)
            if x > x1 - .2: continue
            s = .85 + random.random() * .25
            o = prim("ico", (x, y, .32 * s), (1.0 * s, .8 * s, .62 * s), subdivisions=1, radius=.38)
            tag(o, "bush" if (k + row) % 2 else "bush2")
    # 看板柱（文字由程式畫）：three z 0.45
    box((x0 + x1) / 2 - .03, (x0 + x1) / 2 + .03, -0.48, -0.42, 0, 1.0, "beam")
box(-0.4, 0.4, -0.3, 3.4, 0, .03, "path")                                  # 兩塊園子中間的小路

# ---------- 製茶坊（右，three x 4.3~7.9）----------
HX0, HX1 = 4.3, 7.9
box(HX0, HX1, -0.2, 2.4, 0, .12, "stone")
for x in (HX0 + .1, HX1 - .1):
    for y in (-0.1, 2.3):
        box(x - .07, x + .07, y - .07, y + .07, .12, 2.6 if y > 1 else 2.3, "beam")
ang = math.atan2(.3, 2.4)
tag(prim("cube", ((HX0 + HX1) / 2, 1.1, 2.5), ((HX1 - HX0) / 2 + .35, 1.5, .05), rot=(ang, 0, 0)), "roof")
box(HX0, HX1, 2.3, 2.4, .12, 2.6, "wood")                                    # 後牆
# 紀錄板（合格率表，文字由程式畫）：three x 6.1、y 1.75、z -2.25
box(5.0, 7.2, 2.22, 2.28, 1.05, 2.4, "board")
# 萎凋架：三層圓竹篩，three x 5.0、z -1.0
for x in (4.5, 5.5):
    for y in (.6, 1.4):
        box(x - .03, x + .03, y - .03, y + .03, .12, 1.7, "bamboo")
for z in (.5, .95, 1.4):
    for (x, y) in [(4.75, .8), (5.25, 1.2)]:
        tag(prim("cyl", (x, y, z), vertices=16, radius=.36, depth=.04), "bamboo")
# 炒茶鍋與揉捻桌
tag(prim("cyl", (7.1, 1.4, .55), vertices=14, radius=.45, depth=.85), "beam")
tag(prim("uv", (7.1, 1.4, .95), (1, 1, .35), segments=14, ring_count=7, radius=.42), "metal")
box(6.0, 7.0, .1, .6, .12, .85, "wood")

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
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "beauty_env.glb"), export_format="GLB", export_yup=True, export_apply=True)
print("EXPORTED")
