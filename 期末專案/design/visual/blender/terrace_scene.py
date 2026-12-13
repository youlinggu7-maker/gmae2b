# 十格梯田場景：同一份幾何、同一個遊戲狀態，用三種視覺風格算圖。
# 執行：blender -b --factory-startup -P terrace_scene.py -- <輸出資料夾> <角色sprite.png> [toon,diorama,fog]
import sys, os, math, random
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, SPRITE = argv[0], argv[1]
STYLES = argv[2].split(",") if len(argv) > 2 else ["toon", "diorama", "fog"]
EXPORT = "export" in STYLES   # 只輸出靜態環境 GLB（田地、茶樹、角色由遊戲程式產生）
os.makedirs(OUT, exist_ok=True)

# ---------- 遊戲狀態（三張圖相同） ----------
M_PLOTS = {0, 1, 5, 6}      # 微霧田 4 塊
SELECTED = {2, 7}           # 委託：再改 2 塊 → M 4→6，總數維持 10

# ---------- 調色盤 ----------
PAL = {
    "toon": dict(grass="#8fcf5a", grass2="#b9e07a", soil="#8a5a3a", soil_side="#b07848", stone="#c9b79a",
                 tea="#3f9b3c", tea2="#5dbb46", straw="#f0c95a", wood="#a8703f", metal="#7fa6c8",
                 tank="#e86f4f", roof="#7a4a3a", path="#f1d9a2", mist="#ffffff", hl="#ffd23f",
                 mountain="#7fb8a0", tree="#4f9e48", trunk="#8a5a36", ground="#9fd468",
                 sky_top="#8fd3ff", sky_bot="#fff2c8", sun="#fff1d6", outline="#3b2a1f"),
    "diorama": dict(grass="#a8dca0", grass2="#c9ebb0", soil="#b88a6a", soil_side="#d3a27c", stone="#e6dccb",
                    tea="#6fbf86", tea2="#8fd29a", straw="#f6dc8e", wood="#cfa07a", metal="#a9c4e0",
                    tank="#f4a6a0", roof="#b88a9a", path="#fbeac2", mist="#ffffff", hl="#ffcf5c",
                    mountain="#b5d9c8", tree="#86c98e", trunk="#b48a6a", ground="#a8dca0",
                    sky_top="#e9e4ff", sky_bot="#fff4ea", sun="#fff7ee", outline="#000000"),
    "fog": dict(grass="#6f9a7c", grass2="#8fae86", soil="#6b5444", soil_side="#8a6e58", stone="#a8a89a",
                tea="#2f6e55", tea2="#3f8466", straw="#c9ae6a", wood="#7d6650", metal="#296ca3",
                tank="#296ca3", roof="#3b4f5e", path="#c8c2a8", mist="#e5e6f5", hl="#35e9d1",
                mountain="#5f7f86", tree="#355e4f", trunk="#5a4a3c", ground="#6f9a7c",
                sky_top="#9fb4c4", sky_bot="#e5e6f5", sun="#f2efe4", outline="#000000"),
}

def lin(hexs):
    h = hexs.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0])

# ---------- 清空場景 ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(7)

def link(o, coll="scene"):
    return o

def prim(kind, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    fn = {"cube": bpy.ops.mesh.primitive_cube_add, "cyl": bpy.ops.mesh.primitive_cylinder_add,
          "cone": bpy.ops.mesh.primitive_cone_add, "ico": bpy.ops.mesh.primitive_ico_sphere_add,
          "plane": bpy.ops.mesh.primitive_plane_add}[kind]
    fn(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object
    o.scale = scale
    return o

def box(x0, x1, y0, y1, z0, z1):
    return prim("cube", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2))

# 每個物件記錄語意顏色 key、是否加描邊、是否屬於背景組
OBJS = []
def tag(o, key, outline=True, group="main"):
    OBJS.append((o, key, outline, group))
    return o

# ---------- 島嶼／地面 ----------
tag(prim("cyl", (0, 0, -0.15), vertices=16, radius=9.5, depth=0.3), "grass", False)
tag(prim("cone", (0, 0, -2.3), vertices=16, radius1=6.0, radius2=9.5, depth=4.0), "soil_side", False, "island")
tag(prim("cone", (0, 0, -1.2), vertices=16, radius1=8.7, radius2=9.3, depth=0.35), "soil", False, "island")
tag(prim("plane", (0, 0, -0.03), size=260), "ground", False, "far")

# 背山（梯田嵌進山坡）
hill = tag(prim("ico", (0, 5.8, -0.4), (1.0, 0.45, 0.36), subdivisions=2, radius=8), "grass2")

# ---------- 梯田 ----------
ROWS = [(-0.9, 1.3, 0.35), (1.7, 3.9, 1.05)]   # (y0, y1, 頂面高度)
XS = [-4, -2, 0, 2, 4]
tag(box(-5.2, 5.2, -1.0, 1.4, 0, 0.35), "stone")
tag(box(-5.2, 5.2, 1.4, 4.2, 0, 1.05), "stone")

for r, (y0, y1, zt) in enumerate(ROWS):
    yc = (y0 + y1) / 2
    for c, x in enumerate(XS):
        i = r * 5 + c
        if EXPORT:
            continue
        is_m = i in M_PLOTS
        tag(box(x - 0.9, x + 0.9, y0, y1, zt, zt + 0.08), "soil" if is_m else "grass")
        top = zt + 0.08
        # 茶樹 2 行 × 3 叢
        for dy in (-0.5, 0.5):
            for dx in (-0.55, 0, 0.55):
                s = random.uniform(0.9, 1.1)
                b = prim("ico", (x + dx, yc + dy, top + 0.2), (0.34 * s, 0.3 * s, 0.26 * s), subdivisions=1, radius=1)
                b.rotation_euler[2] = random.uniform(0, 3.14)
                tag(b, "tea" if is_m else "tea2")
        if is_m:
            # 微霧噴頭與霧氣
            tag(prim("cyl", (x, yc, top + 0.45), vertices=6, radius=0.04, depth=0.9), "metal")
            tag(prim("ico", (x, yc, top + 0.92), subdivisions=1, radius=0.09), "metal")
            for k in range(4):
                a = k * 1.6
                tag(prim("ico", (x + 0.3 * math.cos(a), yc + 0.3 * math.sin(a), top + 0.95 + 0.06 * k),
                         subdivisions=2, radius=0.2 + 0.04 * k), "mist", False, "mist")
        else:
            # 草生田：稻草帶 + 草叢
            for dy in (-1.0, 0.0, 1.0):
                if abs(dy) < 1.05:
                    tag(box(x - 0.8, x + 0.8, yc + dy - 0.12, yc + dy + 0.12, top, top + 0.035), "straw", False)
            for k in range(10):
                tag(prim("cone", (x + random.uniform(-0.8, 0.8), yc + random.uniform(-1.0, 1.0), top + 0.08),
                         vertices=4, radius1=0.07, radius2=0, depth=0.18), "grass2", False)
        if i in SELECTED:
            # 委託選取框
            t = 0.06
            hz = top + 0.05
            for (a0, a1, b0, b1) in [(x - 0.95, x + 0.95, y0 - 0.05, y0 + t), (x - 0.95, x + 0.95, y1 - t, y1 + 0.05),
                                     (x - 0.95, x - 0.95 + t, y0, y1), (x + 0.95 - t, x + 0.95, y0, y1)]:
                tag(box(a0, a1, b0, b1, hz, hz + 0.05), "hl", False, "hl")
            tag(prim("ico", (x, yc, top + 1.5), (0.22, 0.22, 0.34), subdivisions=0, radius=1), "hl", True, "hl")

# ---------- 圍籬（固定 10 塊） ----------
def fence_line(p0, p1, n):
    for k in range(n + 1):
        t = k / n
        x = p0[0] + (p1[0] - p0[0]) * t
        y = p0[1] + (p1[1] - p0[1]) * t
        tag(box(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, 0.7), "wood")
    L = math.dist(p0, p1)
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    for h in (0.3, 0.58):
        r = prim("cube", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, h), (L / 2, 0.03, 0.035))
        r.rotation_euler[2] = ang
        tag(r, "wood")

fence_line((-5.6, -1.4), (-0.6, -1.4), 5)
fence_line((0.6, -1.4), (5.6, -1.4), 5)     # 中間留出入口
fence_line((-5.6, -1.4), (-5.6, 4.4), 6)
fence_line((5.6, -1.4), (5.6, 4.4), 6)

# ---------- 水塔 ----------
WX, WY = 6.5, 3.2
for dx in (-0.6, 0.6):
    for dy in (-0.6, 0.6):
        tag(prim("cyl", (WX + dx, WY + dy, 1.5), vertices=6, radius=0.08, depth=3.0), "wood")
tag(box(WX - 0.85, WX + 0.85, WY - 0.85, WY + 0.85, 2.95, 3.1), "wood")
tag(prim("cyl", (WX, WY, 3.8), vertices=12, radius=1.0, depth=1.4), "tank")
tag(prim("cone", (WX, WY, 4.8), vertices=12, radius1=1.15, radius2=0.1, depth=0.6), "roof")
pipe = prim("cyl", (WX - 1.9, WY, 0.25), vertices=6, radius=0.07, depth=3.0)
pipe.rotation_euler[1] = math.pi / 2
tag(pipe, "metal")

# ---------- 小路 ----------
pts = []
for k in range(17):
    t = k / 16
    x = (1 - t) ** 2 * 3.6 + 2 * (1 - t) * t * 5.5 + t * t * 0.0
    y = (1 - t) ** 2 * -9.2 + 2 * (1 - t) * t * -4.0 + t * t * -1.4
    pts.append((x, y))
verts, faces = [], []
for k, (x, y) in enumerate(pts):
    if k < len(pts) - 1:
        nx, ny = pts[k + 1][0] - x, pts[k + 1][1] - y
    else:
        nx, ny = x - pts[k - 1][0], y - pts[k - 1][1]
    L = math.hypot(nx, ny)
    px, py = -ny / L * 0.7, nx / L * 0.7
    verts += [(x + px, y + py, 0.02), (x - px, y - py, 0.02)]
    if k:
        a = 2 * k
        faces.append((a - 2, a - 1, a + 1, a))
me = bpy.data.meshes.new("path")
me.from_pydata(verts, [], faces)
po = bpy.data.objects.new("path", me)
scene.collection.objects.link(po)
tag(po, "path", False)

# ---------- 委託告示牌 ----------
tag(box(2.35, 2.45, -2.45, -2.35, 0, 1.2), "wood")
tag(box(3.35, 3.45, -2.45, -2.35, 0, 1.2), "wood")
tag(box(2.25, 3.55, -2.48, -2.32, 0.75, 1.45), "straw")

# ---------- 樹與岩石 ----------
for (x, y, s) in [(-7.6, -2.6, 1.0), (-7.8, 2.5, 1.2), (7.8, -3, 0.9), (7.2, 5, 1.2), (-5.2, 6.8, 1.1),
                  (4.6, 7.6, 1.0), (-6.5, -6, 0.9), (-2.8, 8.0, 1.2), (2.2, 8.2, 1.0)]:
    tag(prim("cyl", (x, y, 0.4 * s), vertices=6, radius=0.15 * s, depth=0.8 * s), "trunk")
    tag(prim("cone", (x, y, 1.5 * s), vertices=7, radius1=0.9 * s, depth=1.8 * s), "tree")
    tag(prim("cone", (x, y, 2.3 * s), vertices=7, radius1=0.65 * s, depth=1.3 * s), "tree")
for (x, y, s) in [(-3, -4, 0.4), (6.5, -1, 0.5), (-7, 1, 0.35), (1.5, -6.5, 0.3)]:
    tag(prim("ico", (x, y, 0.1), (s, s * 0.8, s * 0.6), subdivisions=1, radius=1), "stone")

# ---------- 遠山（只在 toon / fog 出現） ----------
for (x, y, r, h) in [(-30, 45, 22, 14), (5, 60, 30, 20), (38, 48, 24, 12), (-55, 70, 30, 18), (60, 75, 30, 22)]:
    tag(prim("cone", (x, y, h / 2 - 1), vertices=8, radius1=r, depth=h), "mountain", False, "far")

# ---------- 角色（2D 紙片） ----------
img = bpy.data.images.load(SPRITE)
iw, ih = img.size
FH = 1.35
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
farmer = bpy.context.active_object
farmer.scale = (FH * iw / ih, FH, 1)
farmer.rotation_euler = (math.pi / 2, 0, 0)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
for v in farmer.data.vertices:
    v.co.z += FH / 2
FARM_LOC = (1.15, -1.9, 0.0)
farmer.location = FARM_LOC
shadow = prim("cyl", (FARM_LOC[0], FARM_LOC[1], 0.03), (0.42, 0.22, 1), vertices=16, radius=1, depth=0.01)

# ---------- 相機 ----------
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 34
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (6.2, -11.8, 7.4)
target = (0.6, 0.9, 0.5)
d = [target[i] - cam.location[i] for i in range(3)]
cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
scene.camera = cam
cam_data.clip_end = 400
# 角色面向相機（只轉 Z）
farmer.rotation_euler[2] = math.atan2(cam.location[1] - FARM_LOC[1], cam.location[0] - FARM_LOC[0]) - (-math.pi / 2) - math.pi
farmer.rotation_euler[2] = math.atan2(cam.location[0] - FARM_LOC[0], -(cam.location[1] - FARM_LOC[1])) * -1

# ---------- 燈光 ----------
sun_data = bpy.data.lights.new("sun", "SUN")
sun = bpy.data.objects.new("sun", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), math.radians(-10), math.radians(-35))

# ---------- 算圖設定 ----------
eng_ok = None
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        scene.render.engine = eng
        eng_ok = eng
        break
    except TypeError:
        pass
print("ENGINE", eng_ok)
scene.render.resolution_x, scene.render.resolution_y = 1600, 900
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
try:
    scene.eevee.taa_render_samples = 48
except Exception:
    pass
for attr, val in [("use_shadows", True), ("shadow_ray_count", 2), ("use_fast_gi", True)]:
    try:
        setattr(scene.eevee, attr, val)
    except Exception:
        pass
scene.view_settings.view_transform = "Standard"

FOG = dict(on=False, color=(1, 1, 1, 1), near=14.0, far=60.0, maxf=0.0)

def fog_wrap(nt, shader_out):
    if not FOG["on"]:
        return shader_out
    N, Lk = nt.nodes, nt.links
    camd = N.new("ShaderNodeCameraData")
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = FOG["near"]
    mr.inputs["From Max"].default_value = FOG["far"]
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = FOG["maxf"]
    out_name = "View Distance" if "View Distance" in camd.outputs else "View Z Depth"
    Lk.new(camd.outputs[out_name], mr.inputs["Value"])
    em = N.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = FOG["color"]
    mix = N.new("ShaderNodeMixShader")
    Lk.new(mr.outputs["Result"], mix.inputs["Fac"])
    Lk.new(shader_out, mix.inputs[1])
    Lk.new(em.outputs["Emission"], mix.inputs[2])
    return mix.outputs["Shader"]

def make_mat(name, rgba, style, alpha=1.0, emissive=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, Lk = nt.nodes, nt.links
    for n in list(N):
        N.remove(n)
    out = N.new("ShaderNodeOutputMaterial")
    if emissive:
        e = N.new("ShaderNodeEmission")
        e.inputs["Color"].default_value = rgba
        e.inputs["Strength"].default_value = 1.4
        sh = e.outputs["Emission"]
    elif style == "toon":
        dif = N.new("ShaderNodeBsdfDiffuse")
        s2r = N.new("ShaderNodeShaderToRGB")
        ramp = N.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (0.58, 0.55, 0.72, 1)   # 帶點紫的陰影
        ramp.color_ramp.elements[1].position = 0.4
        ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
        mul = N.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 1.0
        mul.inputs[6].default_value = rgba
        e = N.new("ShaderNodeEmission")
        Lk.new(dif.outputs[0], s2r.inputs[0])
        Lk.new(s2r.outputs["Color"], ramp.inputs["Fac"])
        Lk.new(ramp.outputs["Color"], mul.inputs[7])
        Lk.new(mul.outputs[2], e.inputs["Color"])
        sh = e.outputs["Emission"]
    else:
        p = N.new("ShaderNodeBsdfPrincipled")
        p.inputs["Base Color"].default_value = rgba
        p.inputs["Roughness"].default_value = 0.85 if style == "diorama" else 0.95
        sh = p.outputs["BSDF"]
    if alpha < 1.0:
        tr = N.new("ShaderNodeBsdfTransparent")
        mx = N.new("ShaderNodeMixShader")
        mx.inputs["Fac"].default_value = alpha
        Lk.new(tr.outputs[0], mx.inputs[1])
        Lk.new(sh, mx.inputs[2])
        sh = mx.outputs["Shader"]
    sh = fog_wrap(nt, sh)
    Lk.new(sh, out.inputs["Surface"])
    return m

def sprite_mat(style):
    m = bpy.data.materials.new("sprite_" + style)
    m.use_nodes = True
    nt = m.node_tree
    N, Lk = nt.nodes, nt.links
    for n in list(N):
        N.remove(n)
    out = N.new("ShaderNodeOutputMaterial")
    tex = N.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Cubic"
    e = N.new("ShaderNodeEmission")
    e.inputs["Strength"].default_value = 1.0 if style != "fog" else 0.92
    tr = N.new("ShaderNodeBsdfTransparent")
    mx = N.new("ShaderNodeMixShader")
    Lk.new(tex.outputs["Color"], e.inputs["Color"])
    Lk.new(tex.outputs["Alpha"], mx.inputs["Fac"])
    Lk.new(tr.outputs[0], mx.inputs[1])
    Lk.new(fog_wrap(nt, e.outputs["Emission"]), mx.inputs[2])
    Lk.new(mx.outputs["Shader"], out.inputs["Surface"])
    return m

def world(style, P):
    w = bpy.data.worlds.new("w_" + style)
    scene.world = w
    w.use_nodes = True
    N, Lk = w.node_tree.nodes, w.node_tree.links
    for n in list(N):
        N.remove(n)
    out = N.new("ShaderNodeOutputWorld")
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lin(P["sky_bot"])
    ramp.color_ramp.elements[1].color = lin(P["sky_top"])
    ramp.color_ramp.elements[0].position = 0.25
    bg_cam = N.new("ShaderNodeBackground")
    bg_amb = N.new("ShaderNodeBackground")
    bg_amb.inputs["Color"].default_value = lin(P["sky_top"])
    bg_amb.inputs["Strength"].default_value = {"toon": 0.3, "diorama": 0.9, "fog": 0.8}[style]
    lp = N.new("ShaderNodeLightPath")
    mix = N.new("ShaderNodeMixShader")
    Lk.new(tc.outputs["Window"], sep.inputs[0])
    Lk.new(sep.outputs["Y"], ramp.inputs["Fac"])
    Lk.new(ramp.outputs["Color"], bg_cam.inputs["Color"])
    Lk.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    Lk.new(bg_amb.outputs[0], mix.inputs[1])
    Lk.new(bg_cam.outputs[0], mix.inputs[2])
    Lk.new(mix.outputs[0], out.inputs["Surface"])

def add_outline(o, mat):
    o.data.materials.append(mat)
    mod = o.modifiers.new("outline", "SOLIDIFY")
    mod.thickness = 0.045
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = len(o.data.materials) - 1

if EXPORT:
    P = PAL["fog"]
    for o in (farmer, shadow, cam, sun):
        bpy.data.objects.remove(o, do_unlink=True)
    by_key = {}
    for o, key, outl, group in OBJS:
        if group == "island":
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        if key not in by_key:
            m = bpy.data.materials.new("env_" + key)
            m.use_nodes = True
            p = m.node_tree.nodes.get("Principled BSDF")
            p.inputs["Base Color"].default_value = lin(P[key])
            p.inputs["Roughness"].default_value = 0.95
            by_key[key] = (m, [])
        o.data.materials.clear()
        o.data.materials.append(by_key[key][0])
        by_key[key][1].append(o)
    # 同材質合併，減少平板上的 draw call
    for key, (m, objs) in by_key.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1:
            bpy.ops.object.join()
        bpy.context.view_layer.objects.active.name = "env_" + key
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "terrace_env.glb"), export_format="GLB",
                              export_yup=True, export_apply=True)
    print("EXPORTED", os.path.join(OUT, "terrace_env.glb"))
    sys.exit(0)
# ---------- 依風格算圖 ----------
for style in STYLES:
    P = PAL[style]
    FOG.update(on=(style == "fog"), color=lin("#d9dde6"), near=12.0, far=70.0, maxf=0.82)
    world(style, P)
    sun_data.color = lin(P["sun"])[:3]
    sun_data.energy = {"toon": 3.2, "diorama": 3.6, "fog": 2.4}[style]
    sun_data.angle = math.radians({"toon": 2, "diorama": 12, "fog": 20}[style])
    mats = {}
    outline_mat = make_mat("outline_" + style, lin(P["outline"]), style, emissive=True)
    outline_mat.use_backface_culling = True
    for o, key, outl, group in OBJS:
        o.data.materials.clear()
        o.modifiers.clear()
        hide = (group == "far" and style == "diorama") or (group == "island" and style != "diorama")
        o.hide_render = hide
        o.visible_shadow = group not in ("far", "mist", "hl")
        k = (key, group)
        if k not in mats:
            if group == "mist":
                mats[k] = make_mat(f"{key}_{style}", lin(P[key]), style, alpha=0.38, emissive=True)
            elif group == "hl":
                mats[k] = make_mat(f"{key}_{style}", lin(P[key]), style, emissive=True)
            else:
                mats[k] = make_mat(f"{key}_{style}", lin(P[key]), style)
        o.data.materials.append(mats[k])
        if style == "toon" and outl and o.type == "MESH":
            add_outline(o, outline_mat)
        if style == "diorama":
            for poly in o.data.polygons:
                poly.use_smooth = False
    farmer.data.materials.clear()
    farmer.data.materials.append(sprite_mat(style))
    farmer.visible_shadow = False
    shadow.data.materials.clear()
    shadow.data.materials.append(make_mat("shadow_" + style, (0.05, 0.08, 0.05, 1), style, alpha=0.35, emissive=True))
    shadow.visible_shadow = False
    # 鏡頭：diorama 稍微拉遠以看見浮島剖面
    if style == "diorama":
        cam.location = (10.5, -19.0, 12.0)
    else:
        cam.location = (6.2, -11.8, 7.4)
    tg = (0.4, -0.6, -0.2) if style == "diorama" else target
    d = [tg[i] - cam.location[i] for i in range(3)]
    cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
    if style == "diorama":
        cam_data.lens = 33
    else:
        cam_data.lens = 34
    farmer.rotation_euler[2] = math.atan2(cam.location[0] - FARM_LOC[0], -(cam.location[1] - FARM_LOC[1]))
    scene.render.filepath = os.path.join(OUT, f"{style}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", style)


