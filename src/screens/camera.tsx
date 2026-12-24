/** Cámara dentro de la app: para no salir de LightW en medio del entreno. Con temporizador, para apoyar el teléfono y posar. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { editLive, live, saveWorkout, workouts } from '../data/store';
import { dropPhoto, savePhoto, shrinkImage } from '../data/photos';
import { inClaude, pickFile } from '../ui/device';
import { Button, cx, Icon, IconButton, toast } from '../ui/kit';
import { buzz, play, pulse } from '../ui/motion';
import { close, openPage, useLayer } from '../ui/nav';

const RATIO = 3 / 4, WAITS = [0, 3, 10];
let face: 'environment' | 'user' = 'environment', wait = 0;
/** Saca o elige una foto. Devuelve null si te arrepientes. `duo` = título de una foto doble: primero lo que ves y después tú, en una sola imagen. */
export function takePhoto(duo?: string): Promise<Blob | null> { return new Promise(ok => { let out: Blob | null = null; const l = openPage(() => <Camera duo={duo} done={b => { out = b; close(l); }} />, { key: 'cam', cls: 'cam', label: 'Cámara', drag: false, onClose: () => setTimeout(() => ok(out), 20) }); if (!l) ok(null); }); }

/** Junta las dos fotos: una llena el cuadro y la otra va chica en la esquina. */
export async function join2(big: Blob, small: Blob): Promise<Blob> {
  const [a, b] = await Promise.all([createImageBitmap(big), createImageBitmap(small)]), W = 900, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; const put = (m: ImageBitmap, x: number, y: number, w: number, h: number) => { const k = Math.max(w / m.width, h / m.height); g.drawImage(m, (m.width - w / k) / 2, (m.height - h / k) / 2, w / k, h / k, x, y, w, h); };
  put(a, 0, 0, W, H); const w = 276, h = 368, x = 34, y = 34, r = 44; g.fillStyle = '#f6effc'; g.beginPath(); g.roundRect(x - 8, y - 8, w + 16, h + 16, r + 8); g.fill(); g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); put(b, x, y, w, h); g.restore(); a.close(); b.close(); return new Promise((ok, no) => c.toBlob(q => (q ? ok(q) : no(new Error('foto'))), 'image/jpeg', 0.86));
}
type Shot = { b: Blob; u: string };
function Camera({ done, duo }: { done: (b: Blob) => void; duo?: string }) {
  const layer = useLayer(), v = useRef<HTMLVideoElement>(null), st = useRef<MediaStream | null>(null), [f, setF] = useState(face), [bad, setBad] = useState(''), [on, setOn] = useState(false), [shot, setShot] = useState<Shot | null>(null), [first, setFirst] = useState<Shot | null>(null), [two, setTwo] = useState<Shot | null>(null), [swap, setSwap] = useState(false), [busy, setBusy] = useState(false), [w, setW] = useState(wait), [n, setN] = useState(0), t = useRef(0), fl = useRef<HTMLElement>(null), num = useRef<HTMLElement>(null), firstR = useRef<Shot | null>(null), snapR = useRef(() => {});
  const stop = () => { st.current?.getTracks().forEach(x => x.stop()); st.current = null; };
  useEffect(() => {
    let off = false; if (shot) { stop(); return; } if (first) stop(); setOn(false); setBad(''); const md = navigator.mediaDevices; if (!md?.getUserMedia) { setBad('Este navegador no deja usar la cámara desde la app.'); return; }
    md.getUserMedia({ audio: false, video: { facingMode: f, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(async s => { if (off) { s.getTracks().forEach(x => x.stop()); return; } st.current = s; const e = v.current!; e.srcObject = s; await e.play().catch(() => {}); setOn(true); /* segunda foto: se saca sola, con cuenta corta */ if (first) auto(); }).catch(e => { if (off) return; if (first) { setShot(first); return; } setBad(/NotAllowed|Permission|Security/i.test(e?.name) ? (inClaude ? 'Dentro de Claude no pude abrir la cámara. Elige una foto de tu galería, o usa LightW instalada en tu teléfono.' : 'La cámara está bloqueada. Actívala en los permisos de LightW o elige una foto de tu galería.') : 'No encontré una cámara disponible.'); });
    return () => { off = true; stop(); };
  }, [f, !!shot]);
  useEffect(() => () => { clearTimeout(t.current); }, []);
  const snap = () => { const e = v.current; if (!e || !e.videoWidth) return; const vw = e.videoWidth, vh = e.videoHeight, cw = Math.min(vw, vh * RATIO), ch = cw / RATIO, c = document.createElement('canvas'), k = Math.min(1, 1440 / cw); c.width = Math.round(cw * k); c.height = Math.round(ch * k); const g = c.getContext('2d')!; if (f === 'user') { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(e, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, c.width, c.height); play(fl.current, { opacity: [0.9, 0] }, 320); buzz('ok'); c.toBlob(async b => {
    if (!b) return; const x = { b, u: URL.createObjectURL(b) }; if (!duo) { setShot(x); return; } if (firstR.current) { setTwo(x); setShot(firstR.current); return; }
    const cams = await navigator.mediaDevices.enumerateDevices().then(l => l.filter(d => d.kind === 'videoinput').length).catch(() => 1); if (cams < 2) { setShot(x); return; } firstR.current = x; setFirst(x); setOn(false); setF(f === 'user' ? 'environment' : 'user'); }, 'image/jpeg', 0.88); };
  const auto = () => { const go = (k: number) => { setN(k); if (!k) { snapR.current(); return; } buzz('tap'); requestAnimationFrame(() => pulse(num.current)); t.current = window.setTimeout(() => go(k - 1), 850); }; t.current = window.setTimeout(() => go(3), 500); };
  snapR.current = snap; const again = () => { clearTimeout(t.current); firstR.current = null; setFirst(null); setTwo(null); setSwap(false); setShot(null); setF(face); }, use = async () => { if (!shot || busy) return; if (!two) { done(shot.b); return; } setBusy(true); try { done(await join2(swap ? two.b : shot.b, swap ? shot.b : two.b)); } catch { toast('No pude juntar las fotos'); setBusy(false); } };
  const press = () => { if (n) { clearTimeout(t.current); setN(0); return; } if (!w) return snap(); const go = (k: number) => { setN(k); if (!k) return snap(); buzz('tap'); requestAnimationFrame(() => pulse(num.current)); t.current = window.setTimeout(() => go(k - 1), 1000); }; go(w); };
  const gallery = async () => { const x = await pickFile('image/*'); if (!x) return; try { const b = await shrinkImage(x); setShot({ b, u: URL.createObjectURL(b) }); } catch { toast('No pude abrir esa foto'); } };
  return <div class="cm"><header><IconButton icon="x" label="Cerrar la cámara" onClick={() => close(layer!)} />{duo && <b class="cm-d">{duo}</b>}{!shot && !bad && !first && <button type="button" class="cm-t" aria-label={`Temporizador: ${w ? w + ' segundos' : 'apagado'}`} onClick={() => { const x = WAITS[(WAITS.indexOf(w) + 1) % WAITS.length]; wait = x; setW(x); buzz('tap'); }}><Icon n="timer" s={22} />{w ? `${w} s` : duo ? '' : 'Sin espera'}</button>}</header>
    <div class="cm-o"><div class="cm-v">{shot ? <><img src={swap && two ? two.u : shot.u} alt="La foto que sacaste" />{two && <button type="button" class="cm-2" aria-label="Cambiar cuál va grande" onClick={() => { setSwap(!swap); buzz('tap'); }}><img src={swap ? shot.u : two.u} alt="" /></button>}</> : bad ? <p>{bad}</p> : <video ref={v} playsInline muted class={cx(on && 'on', f === 'user' && 'mir')} />}{n > 0 && <strong ref={num as any}>{n}</strong>}<i ref={fl as any} /></div></div>
    {shot ? <footer class="two"><Button big onClick={again}>{bad ? 'Elegir otra' : 'Repetir'}</Button><Button big kind="main" disabled={busy} onClick={() => void use()}>Usar foto</Button></footer> : first ? <footer class="wait"><p>{on ? 'Ahora tú' : 'Dando vuelta la cámara'}</p></footer> : bad ? <footer class="two"><Button big kind="main" onClick={gallery}>Elegir de la galería</Button></footer> : <footer><IconButton icon="photo" label="Elegir de la galería" s={28} onClick={gallery} /><button type="button" class={cx('cm-b', n > 0 && 'go')} aria-label={n ? 'Cancelar' : 'Sacar la foto'} disabled={!on} onClick={press}><i /></button><IconButton icon="flip" label="Cambiar de cámara" s={28} onClick={() => { face = f === 'user' ? 'environment' : 'user'; setF(face); buzz('tap'); }} /></footer>}</div>;
}
/** Foto del entreno en curso, para el resumen y para compartir. */
export async function snapWorkout() { const b = await takePhoto(); if (!b || !live.value) return; const old = live.value.photo, id = await savePhoto(b); editLive(l => { l.photo = id; }); if (old) void dropPhoto(old); toast('Foto guardada en este entreno'); }
/** Foto de un entreno ya guardado. */
export async function photoFor(wid: string): Promise<boolean> { const b = await takePhoto(), w = workouts.value[wid]; if (!b || !w) return false; const old = w.photo, id = await savePhoto(b); saveWorkout({ ...w, photo: id }); if (old) void dropPhoto(old); return true; }
