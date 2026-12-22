/** Imagen para compartir: historia, publicación o sticker sin fondo. Se dibuja en el teléfono; no se sube a ningún lado. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { gradeOf, gradeText, gradeWord } from '../core/grade';
import { workSets } from '../core/stats';
import type { Workout } from '../core/types';
import { cap, dayKey, duration, fmt0, fmt1, fmtDate, plural } from '../core/util';
import { bodyWeight, ex, index, workouts } from '../data/store';
import { drawBody, ratio } from '../ui/bodymap';
import { pickFile, saveFile, shareFile } from '../ui/device';
import { Button, Chip, cx, nice, PageTop, Segments, Switch, toast } from '../ui/kit';
import { openPage } from '../ui/nav';
import { prText, workPaint } from './summary';

type Mode = 'color' | 'foto' | 'sticker'; type Fmt = 'story' | 'post';
export interface ShareOptions { mode: Mode; fmt: Fmt; nota: boolean; res: boolean; pr: boolean; body: boolean; img: ImageBitmap | null }
const PAPER = '#f6effc', INK = '#120a19', CORAL = '#ff5364', GOLD = '#ffc555', MUTE = 'rgba(246,239,252,.78)', W = 1080;
type C = CanvasRenderingContext2D;
const font = (c: C, w: number, px: number, wide = false) => { c.font = `${w} ${wide ? 'expanded ' : ''}${Math.round(px)}px Archivo, system-ui, sans-serif`; try { (c as any).letterSpacing = wide ? `${(-px * 0.025).toFixed(1)}px` : '0px'; } catch { /* sin ajuste */ } };
const cut = (c: C, t: string, max: number) => { if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; };
function lines(c: C, t: string, max: number): string[] { const o: string[] = []; let l = ''; for (const w of t.split(/\s+/)) { const n = l ? l + ' ' + w : w; if (!l || c.measureText(n).width <= max) l = n; else { o.push(l); l = w; } } if (l) o.push(l); return o; }
function title(c: C, t: string, max: number, top: number, rows: number) { for (let px = top; px > 56; px -= 4) { font(c, 900, px, true); const l = lines(c, t, max); if (l.length <= rows && l.every(x => c.measureText(x).width <= max)) return { px, l }; } font(c, 900, 56, true); return { px: 56, l: lines(c, t, max).slice(0, rows).map(x => cut(c, x, max)) }; }
const box = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
/** Disco de pesas gigante: el fondo oscuro donde se encienden los músculos. */
function disc(c: C, x: number, y: number, r: number) { const g = c.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r); g.addColorStop(0, '#442b60'); g.addColorStop(1, '#21122e'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); for (const [k, w, a] of [[0.955, 9, 0.5], [0.8, 26, 0.3], [0.755, 4, 0.6], [0.24, 5, 0.45]]) { c.strokeStyle = `rgba(18,10,25,${a})`; c.lineWidth = w * (r / 430); c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); } }
const brand = (c: C, x: number, y: number, px: number, ink = false) => { font(c, 900, px, true); const a = c.measureText('Light').width; c.textAlign = 'left'; c.fillStyle = ink ? INK : PAPER; c.fillText('Light', x, y); c.fillStyle = ink ? PAPER : CORAL; c.fillText('W', x + a, y); };

/** Bloque de datos: nota, resumen y récords. Devuelve su alto para poder apoyarlo abajo. `ink` = letra oscura, para el póster. */
function block(c: C, w: Workout, o: ShareOptions, bw: number, ink: boolean) {
  const main = ink ? INK : PAPER, soft = ink ? 'rgba(18,10,25,.78)' : MUTE, g = gradeOf(w, index.value, ex, bodyWeight.value), prs = o.pr ? index.value.prs.get(w.id) || [] : [], vol = index.value.volume.get(w.id) || 0, st: [string, string][] = [[duration(w.end - w.start), 'de entreno'], [vol >= 10000 ? fmt1(vol / 1000) + ' t' : fmt0(vol) + ' kg', 'levantados'], [String(workSets(w)), workSets(w) === 1 ? 'serie' : 'series']], show = prs.slice(0, 3), H = (o.nota ? 236 : 0) + (o.res ? 150 : 0) + (show.length ? 78 + show.length * 66 + (prs.length > 3 ? 44 : 0) : 0);
  return { h: H, g, draw(x: number, y: number) {
    c.textAlign = 'left'; if (o.nota) { font(c, 900, 236, true); c.fillStyle = main; const t = gradeText(g.q), tw = c.measureText(t).width; c.fillText(t, x - 8, y + 186); font(c, 850, 54, true); c.fillText(cut(c, gradeWord(g.q), bw - tw - 40), x + tw + 22, y + 126); font(c, 600, 36); c.fillStyle = soft; c.fillText('nota del entreno', x + tw + 24, y + 178); y += 236; }
    if (o.res) { let xx = x; const cw = bw / 3; for (const [a, b] of st) { let px = 66; font(c, 880, px, true); while (px > 34 && c.measureText(a).width > cw - 26) font(c, 880, (px -= 3), true); c.fillStyle = main; c.fillText(a, xx, y + 66); font(c, 600, 34); c.fillStyle = soft; c.fillText(b, xx, y + 112); xx += cw; } y += 150; }
    if (show.length) { const lab = plural(prs.length, 'récord', 'récords'); font(c, 850, 34, true); const lw = c.measureText(lab).width + 44; c.save(); c.shadowColor = 'transparent'; c.fillStyle = GOLD; box(c, x, y, lw, 54, 15); c.fill(); c.fillStyle = INK; c.fillText(lab, x + 22, y + 39); c.restore(); y += 78; for (const p of show) { const v = prText(p)[0]; font(c, 880, 46, true); const vw = c.measureText(v).width; c.textAlign = 'right'; c.fillStyle = ink ? PAPER : GOLD; c.fillText(v, x + bw, y + 44); c.textAlign = 'left'; font(c, 680, 40); c.fillStyle = main; c.fillText(cut(c, ex(p.ex).name, bw - vw - 30), x, y + 44); y += 66; } if (prs.length > 3) { font(c, 600, 32); c.fillStyle = soft; c.fillText(`y ${prs.length - 3} más`, x, y + 32); } }
  } };
}
export async function renderShare(w: Workout, o: ShareOptions, cv = document.createElement('canvas')) {
  await Promise.all(['900 expanded 90px Archivo', '500 36px Archivo', '600 40px Archivo'].map(f => document.fonts?.load(f).catch(() => {}))); const c = cv.getContext('2d')!, story = o.fmt === 'story', mode = o.mode === 'foto' && !o.img ? 'color' : o.mode, P = mode === 'sticker' ? 48 : 72, bw = W - P * 2, name = nice(w.name), date = cap(fmtDate(w.start, { weekday: 'long', day: 'numeric', month: 'long' })), map = workPaint([w]);
  const sticker = mode === 'sticker', ink = mode === 'color', post = ink && !story, B = block(c, w, post ? { ...o, nota: false } : o, bw, ink), T0 = title(c, name, bw, ink ? (story ? 168 : 138) : 104, 2), H = sticker ? Math.round(P * 2 + T0.l.length * T0.px * 0.98 + 80 + B.h + 90) : story ? 1920 : 1350, top = sticker ? P : story ? 220 : 70, bot = sticker ? P : story ? 280 : 70; cv.width = W; cv.height = H; c.textBaseline = 'alphabetic';
  const head = (y: number) => { font(c, 900, T0.px, true); c.textAlign = 'left'; c.fillStyle = PAPER; T0.l.forEach((l, i) => c.fillText(l, P - 4, y + T0.px * 0.8 + i * T0.px * 0.98)); const e = y + T0.l.length * T0.px * 0.98; font(c, 500, 40); c.fillStyle = MUTE; c.fillText(cut(c, date, bw), P, e + 40); return e + 70; };
  if (sticker) { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; c.shadowOffsetY = 3; const y = head(top); B.draw(P, y + 14); brand(c, P, H - P - 6, 48); return cv; }
  if (mode === 'foto') { const m = o.img!, k = Math.max(W / m.width, H / m.height); c.drawImage(m, (W - m.width * k) / 2, (H - m.height * k) / 2, m.width * k, m.height * k); let g = c.createLinearGradient(0, 0, 0, top + 240); g.addColorStop(0, 'rgba(18,10,25,.62)'); g.addColorStop(1, 'rgba(18,10,25,0)'); c.fillStyle = g; c.fillRect(0, 0, W, top + 240); const hh = T0.l.length * T0.px + 110 + B.h, y0 = H - bot - hh; g = c.createLinearGradient(0, y0 - 260, 0, H); g.addColorStop(0, 'rgba(18,10,25,0)'); g.addColorStop(0.42, 'rgba(18,10,25,.66)'); g.addColorStop(1, 'rgba(18,10,25,.94)'); c.fillStyle = g; c.fillRect(0, y0 - 260, W, H - y0 + 260); brand(c, P, top + 48, 60); if (o.body) { const h = 420; await drawBody(c, 'front', W - P - h * ratio * 2, top, h, map.paint); await drawBody(c, 'back', W - P - h * ratio, top, h, map.paint); } c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 18; const y = head(y0); B.draw(P, y + 14); return cv; }
  // póster: degradado completo, letra negra y el cuerpo encendido sobre un disco
  const g = c.createLinearGradient(0, 0, W * 0.92, H); g.addColorStop(0.04, CORAL); g.addColorStop(0.5, '#d94f8e'); g.addColorStop(0.97, '#7a4df5'); c.fillStyle = g; c.fillRect(0, 0, W, H); brand(c, P, top + 46, 56, true); font(c, 640, 38); c.fillStyle = INK; c.textAlign = 'right'; c.fillText(cut(c, date, 620), W - P, top + 42); c.textAlign = 'left';
  font(c, 900, T0.px, true); c.fillStyle = INK; const ty = top + 104; T0.l.forEach((l, i) => c.fillText(l, P - 6, ty + T0.px * 0.8 + i * T0.px * 0.94)); const y1 = ty + T0.l.length * T0.px * 0.94 + 26, y2 = H - bot - B.h - 20, room = y2 - y1, mid = y1 + room / 2;
  if (story) { if (o.body) { const R = Math.min(500, room / 2), h = R * 1.72; disc(c, W / 2, mid, R); await drawBody(c, 'front', W / 2 - h * ratio + 8, mid - h / 2, h, map.paint); await drawBody(c, 'back', W / 2 - 8, mid - h / 2, h, map.paint); } }
  else { const R = Math.min(430, room / 2 + (o.pr ? 20 : 40)), x = o.nota ? W - R * 0.94 : W / 2, h = R * 1.86; if (o.body) { disc(c, x, mid, R); await drawBody(c, 'front', x - (h * ratio) / 2, mid - h / 2, h, map.paint); } if (o.nota) { const max = o.body ? W - R * 1.94 - P - 10 : bw; let px = 250; const t = gradeText(B.g.q); font(c, 900, px, true); while (px > 120 && c.measureText(t).width > max) font(c, 900, (px -= 6), true); c.fillStyle = INK; const by = y2 - 100; c.fillText(t, P - 8, by); font(c, 850, 46, true); c.fillText(cut(c, gradeWord(B.g.q), Math.max(max, 330)), P, by + 58 + px * 0.13); } }
  B.draw(P, H - bot - B.h); return cv;
}
const blobOf = (cv: HTMLCanvasElement, m: Mode) => new Promise<Blob | null>(r => cv.toBlob(r, m === 'sticker' ? 'image/png' : 'image/jpeg', 0.92));
let last: Omit<ShareOptions, 'img'> = { mode: 'color', fmt: 'story', nota: true, res: true, pr: true, body: true };

export function openShare(id: string) {
  const B = () => {
    const w = workouts.value[id], [o, set] = useState<ShareOptions>({ ...last, mode: last.mode === 'foto' ? 'color' : last.mode, img: null }), r = useRef<HTMLCanvasElement>(null), tok = useRef(0), up = (p: Partial<ShareOptions>) => { const n = { ...o, ...p }; set(n); const { img: _, ...k } = n; last = k; };
    useEffect(() => { const t = ++tok.current; renderShare(w, o).then(c => { const v = r.current; if (t !== tok.current || !v) return; v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); v.classList.add('on'); }).catch(e => console.error('imagen', e)); }, [o]);
    const photo = async () => { const f = await pickFile('image/*'); if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(b.width, b.height)); up({ mode: 'foto', img: k < 1 ? await createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }) : b }); } catch { toast('No pude abrir esa foto'); } };
    const out = async (share: boolean) => { const b = await blobOf(await renderShare(w, o), o.mode), n = `lightw-${dayKey(w.start)}${o.mode === 'sticker' ? '-sticker.png' : '.jpg'}`; if (!b) { toast('No se pudo crear la imagen'); return; } if (share) { const x = await shareFile(n, b, nice(w.name)); if (x === 'saved') toast('Imagen guardada: ya la puedes subir'); } else if (await saveFile(n, b)) toast('Imagen guardada'); };
    const prs = index.value.prs.get(id)?.length; return <><PageTop title={<h2>Compartir</h2>} /><div class="body shr"><div class={cx('shr-v', o.mode === 'sticker' && 'clear', o.fmt === 'post' && 'post')}><canvas ref={r} role="img" aria-label="Vista previa de la imagen" /></div>
      <div class="chips"><Chip on={o.mode === 'color'} onClick={() => up({ mode: 'color' })}>Póster</Chip><Chip on={o.mode === 'foto'} icon="camera" onClick={photo}>{o.img ? 'Cambiar foto' : 'Con mi foto'}</Chip><Chip on={o.mode === 'sticker'} onClick={() => up({ mode: 'sticker' })}>Sticker sin fondo</Chip></div>
      {o.mode !== 'sticker' && <Segments label="Formato" value={o.fmt} onChange={fmt => up({ fmt })} options={[['story', 'Historia'], ['post', 'Publicación']]} />}
      <div class="menu"><Switch label="Nota del entreno" on={o.nota} onChange={nota => up({ nota })} /><Switch label="Tiempo, kilos y series" on={o.res} onChange={res => up({ res })} />{!!prs && <Switch label="Récords del día" on={o.pr} onChange={pr => up({ pr })} />}{o.mode !== 'sticker' && <Switch label="Músculos trabajados" on={o.body} onChange={body => up({ body })} />}</div>
      {o.mode === 'sticker' && <p class="note">Guárdalo y agrégalo encima de tu foto o video en la historia de Instagram.</p>}<div class="row two"><Button kind="main" big icon="share" onClick={() => out(true)}>Compartir</Button><Button big icon="down2" onClick={() => out(false)}>Guardar</Button></div></div></>;
  };
  openPage(() => <B />, { label: 'Compartir entreno' });
}

