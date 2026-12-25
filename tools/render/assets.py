"""Convierte los renders en lo que usa la app: imágenes de ejercicios, encuadres y mapa muscular.
Uso: python3 tools/render/assets.py carpeta_renders          → todo
     python3 tools/render/assets.py carpeta_renders --solo   → solo las fotos de ejercicios que haya en la carpeta; lo demás queda igual
     python3 tools/render/assets.py carpeta_renders --mapa   → solo el mapa muscular (después de shots.mjs body)"""
import sys, glob, os, json, numpy as np, cv2
from PIL import Image
R = sys.argv[1]; OUT = 'public/img'; SOLO = '--solo' in sys.argv; MAPA = '--mapa' in sys.argv; crops = json.load(open('src/assets/crops.json')) if SOLO or MAPA else {}; tot = 0
for f in [] if MAPA else sorted(glob.glob(R + '/ex/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); im.save(f'{OUT}/ex/{n}.webp', quality=76, method=6, alpha_quality=78); tot += os.path.getsize(f'{OUT}/ex/{n}.webp')
    q = R + f'/solo/{n}.png'; a = np.array(Image.open(q).convert('RGBA') if os.path.exists(q) else im)[..., 3]; S = a.shape[0]   # la miniatura se recorta sin las columnas del fondo
    m = cv2.morphologyEx((a > 220).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); y, x = np.where(m); x0, x1, y0, y1 = x.min(), x.max(), y.min(), y.max(); s = max(x1 - x0, y1 - y0) * 1.08; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    crops[n] = [round((cx - s / 2) / S * 100, 1), round((cy - s / 2) / S * 100, 1), round(s / S * 100, 1)]   # izquierda, arriba y lado, en % de la imagen
print(len(crops), 'imágenes', tot // 1024, 'KB')
if SOLO: json.dump(crops, open('src/assets/crops.json', 'w'), separators=(',', ':')); sys.exit()
MUS = 'pecho_sup pecho_med serrato recto_abd oblicuos dorsal espalda_media trap_sup trap_med trap_inf lumbar gluteo_mayor gluteo_medio tfl delt_ant delt_lat delt_post biceps braquial tri_larga tri_lat braquiorradial flexores extensores recto_fem vasto_ext vasto_int aductores isquio_lat isquio_med gemelos soleo tibial cuello_ant cuello_post'.split()
X0, X1, Y0, Y1 = 40, 600, 40, 1200; body = {'w': X1 - X0, 'h': Y1 - Y0}
for v in ('front', 'back'):
    im = np.array(Image.open(f'{R}/body/{v}.png').convert('RGBA')).astype(np.float32) / 255; rgb = im[..., :3]; L = rgb @ np.array([.3, .59, .11], np.float32)
    o = im[..., 3] > .5; lo, hi = np.percentile(L[o], [2, 98]); t = np.clip((L - lo) / (hi - lo), 0, 1.1); g = .10 + .50 * t ** 1.05; tint = np.array([1.0, .88, 1.20], np.float32); out = np.clip(g[..., None] * tint * .7 + rgb / np.maximum(L[..., None], .05) * g[..., None] * .3, 0, 1)
    Image.fromarray((np.dstack([out, im[..., 3]]) * 255 + .5).astype(np.uint8), 'RGBA').crop((X0, Y0, X1, Y1)).save(f'{OUT}/body-{v}.webp', quality=84, method=6)
    a = np.array(Image.open(f'{R}/masks/{v}_none.png').convert('RGBA')).astype(np.float32) + 2; paths = {}
    for m in MUS:
        b = np.array(Image.open(f'{R}/masks/{v}_{m}.png').convert('RGBA')).astype(np.float32) + 2; k = 1 - (b[..., 1] / b[..., 0]) / (a[..., 1] / a[..., 0]); k[a[..., 3] < 128] = 0; k = cv2.GaussianBlur(k, (0, 0), 1.3); M = cv2.resize((k > .42).astype(np.uint8), None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST); M = cv2.morphologyEx(M, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); C, _ = cv2.findContours(M, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); d = ''
        for c in C:
            if cv2.contourArea(c) < 4 * 45: continue
            q = c[:, 0].astype(np.float32); n = len(q); w = 9; ker = np.hanning(w + 2)[1:-1]; ker /= ker.sum(); pad = np.concatenate([q[-w:], q, q[:w]]); q = np.stack([np.convolve(pad[:, i], ker, 'same')[w:-w] for i in range(2)], 1); p = cv2.approxPolyDP(q[:, None].astype(np.float32), 1.5, True)[:, 0] / 2 - [X0, Y0]; p = np.round(p).astype(int); keep = [p[0]]
            for z in p[1:]:
                if (z != keep[-1]).any(): keep.append(z)
            if len(keep) < 3: continue
            d += f'M{keep[0][0]} {keep[0][1]}l' + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(keep, keep[1:])).replace(' -', '-') + 'z'
        if d: paths[m] = d
    body[v] = paths; print(v, len(paths), 'músculos', len(json.dumps(paths)) // 1024, 'KB', os.path.getsize(f'{OUT}/body-{v}.webp') // 1024, 'KB')
json.dump(crops, open('src/assets/crops.json', 'w'), separators=(',', ':')); json.dump(body, open('src/assets/bodymap.json', 'w'), separators=(',', ':'))
