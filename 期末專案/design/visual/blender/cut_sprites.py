# 用 Blender 內建 Python（含 numpy）把角色設定表切成透明 PNG。
# 執行：blender -b --factory-startup -P cut_sprites.py -- <設定表.png> <輸出資料夾>
import sys, os
import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:]
src, outdir = argv[0], argv[1]
os.makedirs(outdir, exist_ok=True)

img = bpy.data.images.load(src)
W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)  # 原點在左下
px = px[::-1]  # 轉成左上原點，方便用圖片座標裁切
print("SHEET", W, H)

# 以比例表示的裁切框 (x0, y0, x1, y1)，座標以左上為原點
CROPS = {
    "front":   (0.000, 0.045, 0.165, 0.485),
    "side":    (0.168, 0.045, 0.310, 0.485),
    "back":    (0.315, 0.045, 0.460, 0.485),
    "walk1":   (0.612, 0.115, 0.740, 0.485),
    "walk2":   (0.740, 0.115, 0.862, 0.485),
    "walk3":   (0.862, 0.115, 0.995, 0.485),
    "pick":    (0.000, 0.575, 0.185, 0.985),
    "observe": (0.207, 0.575, 0.366, 0.985),
    "jump":    (0.546, 0.555, 0.700, 0.985),
    "wave":    (0.860, 0.555, 1.000, 0.985),
}

def key_out(a):
    """從邊緣做洪水填充，把連到邊緣的近白色背景設為透明（保留角色內部的白色腰帶）。"""
    h, w, _ = a.shape
    rgb = a[..., :3]
    bright = rgb.min(axis=2)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    bg = (bright > 0.86) & (sat < 0.10)
    mask = np.zeros((h, w), dtype=bool)
    stack = [(y, x) for x in range(w) for y in (0, h - 1) if bg[y, x]] + \
            [(y, x) for y in range(h) for x in (0, w - 1) if bg[y, x]]
    while stack:
        y, x = stack.pop()
        if mask[y, x] or not bg[y, x]:
            continue
        mask[y, x] = True
        if y > 0: stack.append((y - 1, x))
        if y < h - 1: stack.append((y + 1, x))
        if x > 0: stack.append((y, x - 1))
        if x < w - 1: stack.append((y, x + 1))
    out = a.copy()
    out[..., 3] = np.where(mask, 0.0, 1.0)
    # 邊緣柔化：與透明區相鄰的像素依亮度給半透明
    edge = np.zeros_like(mask)
    edge[1:, :] |= mask[:-1, :]; edge[:-1, :] |= mask[1:, :]
    edge[:, 1:] |= mask[:, :-1]; edge[:, :-1] |= mask[:, 1:]
    edge &= ~mask
    out[..., 3] = np.where(edge, np.clip((0.98 - bright) / 0.25, 0.25, 1.0), out[..., 3])
    return out

def trim(a):
    ys, xs = np.where(a[..., 3] > 0.05)
    if len(ys) == 0:
        return a
    pad = 4
    return a[max(0, ys.min() - pad):ys.max() + pad + 1, max(0, xs.min() - pad):xs.max() + pad + 1]

for name, (x0, y0, x1, y1) in CROPS.items():
    c = px[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
    c = trim(key_out(c))
    h, w, _ = c.shape
    o = bpy.data.images.new(name, w, h, alpha=True)
    o.pixels[:] = c[::-1].ravel()
    o.filepath_raw = os.path.join(outdir, f"farmer_{name}.png")
    o.file_format = "PNG"
    o.save()
    print("SAVED", name, w, h)
