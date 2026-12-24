/** Estudio para compartir: eliges qué, con qué plantilla y dónde. Todo se dibuja en el teléfono. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { goalsOf } from '../core/goals';
import { ex, index, profile, workouts } from '../data/store';
import { readPhoto } from '../data/photos';
import { cardOf, type Card, type Subject } from '../share/cards';
import { renderCard, sharpen, templatesFor, type Fmt, type Opts } from '../share/templates';
import { saveFile, shareFile } from '../ui/device';
import { Button, Chip, cx, Icon, IconButton, PageTop, prompt, Segments, toast } from '../ui/kit';
import { buzz, play, S } from '../ui/motion';
import { openPage } from '../ui/nav';
import { takePhoto } from './camera';
import { composeCard, socialOn } from './community';

export type { Subject };
const MIME = (f: Fmt) => (f === 'sticker' ? 'image/png' : 'image/jpeg'), blobOf = (c: HTMLCanvasElement, f: Fmt) => new Promise<Blob | null>(r => c.toBlob(r, MIME(f), 0.93)); let last: { fmt: Fmt; tpl: Partial<Record<string, string>> } = { fmt: 'story', tpl: {} };
/** Todo lo que se puede compartir de un mismo entreno: completo, cada récord y cada objetivo cumplido. */
function subjects(q: Subject): { q: Subject; name: string }[] {
  if (q.kind === 'semana' || q.kind === 'mes') return [{ q: { kind: 'semana', at: q.at }, name: 'La semana' }, { q: { kind: 'mes', at: q.at }, name: 'El mes' }]; if (q.kind === 'objetivo') return [{ q, name: 'Objetivo' }];
  const g = goalsOf(q.id, profile.value.goals, index.value, ex); return [{ q: { kind: 'entreno', id: q.id }, name: 'Entreno' }, ...g.map(s => ({ q: { kind: 'objetivo', id: s.g.id } as Subject, name: 'Objetivo cumplido' })), ...(index.value.prs.get(q.id) || []).slice(0, 5).map(p => ({ q: { kind: 'record', id: q.id, ex: p.ex } as Subject, name: `Récord, ${ex(p.ex).name.toLowerCase()}` }))];
}
const bitmap = async (b: Blob) => { const m = await createImageBitmap(b, { imageOrientation: 'from-image' }), k = Math.min(1, 2200 / Math.max(m.width, m.height)); return k < 1 ? createImageBitmap(m, { resizeWidth: Math.round(m.width * k), resizeHeight: Math.round(m.height * k), resizeQuality: 'high' }) : m; };
/** La imagen del antes y después, en el tamaño que usa el muro. */
export async function pairImage(wid: string): Promise<Blob | null> { const d = cardOf({ kind: 'entreno', id: wid }); if (!d?.duo) return null; const l = await Promise.all([d.duo.pre, d.duo.post].map(readPhoto)); if (!l[0] || !l[1]) return null; return blobOf(await renderCard(d, { tpl: 'duo', fmt: 'post', hero: d.heroes[0], img: null, pair: [await bitmap(l[0]), await bitmap(l[1])] }), 'post'); }
export const openShare = (q: Subject | string, tpl?: string) => openPage(() => <Studio q={typeof q === 'string' ? { kind: 'entreno', id: q } : q} start={tpl} />, { label: 'Compartir', key: 'share' });

function Studio({ q, start }: { q: Subject; start?: string }) {
  const subs = useMemo(() => subjects(q).filter(s => cardOf(s.q)), []), [at, setAt] = useState(() => Math.max(0, subs.findIndex(s => s.q.kind === q.kind && ('ex' in q ? (s.q as any).ex === q.ex : true)))), sub = subs[at], d = useMemo(() => (sub ? cardOf(sub.q) : null), [at, workouts.value]);
  const [fmt, setFmt] = useState<Fmt>(last.fmt), [img, setImg] = useState<ImageBitmap | null>(null), [hero, setHero] = useState(0), [tick, setTick] = useState(0), [busy, setBusy] = useState(false), [text, setText] = useState<string | null>(null), list = d ? templatesFor(d, fmt) : [], key = (d?.kind || '') + (fmt === 'sticker' ? '-s' : ''), [picked, setPicked] = useState<string | null>(start || null), [pair, setPair] = useState<[ImageBitmap, ImageBitmap] | null>(null), tpl = list.find(t => t.id === (picked || last.tpl[key])) || list[0], cv = useRef<HTMLCanvasElement>(null), tok = useRef(0);
  const h = d?.heroes[Math.min(hero, d.heroes.length - 1)], o: Opts | null = d && tpl && h ? { tpl: tpl.id, fmt, hero: h, img, pair } : null, caption = text ?? (d ? `${d.caption} #LightW` : '');
  useEffect(() => { let off = false; if (d?.photo && !img) readPhoto(d.photo).then(b => (b ? bitmap(b) : null)).then(b => { if (b && !off) setImg(b); }).catch(() => {}); return () => { off = true; }; }, [d?.photo]);
  useEffect(() => { let off = false; if (d?.duo && !pair) Promise.all([d.duo.pre, d.duo.post].map(async x => { const b = await readPhoto(x); return b ? bitmap(b) : null; })).then(([a, b]) => { if (a && b && !off) setPair([a, b]); }).catch(() => {}); return () => { off = true; }; }, [d?.duo?.pre, d?.duo?.post]);
  // la foto del maniquí en grande llega un poco después y reemplaza a la chica
  useEffect(() => { let off = false; if (d) sharpen(d.star, d.side).then(ok => { if (ok && !off) setTick(t => t + 1); }).catch(() => {}); return () => { off = true; }; }, [d]);
  useEffect(() => { if (!o || !d) return; const n = ++tok.current, v = cv.current!, k = Math.min(1, (v.parentElement!.clientWidth * Math.min(3, devicePixelRatio || 1)) / 1080 + 0.08); renderCard(d, o, k).then(c => { if (n !== tok.current) return; v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); v.classList.add('on'); }).catch(e => console.error('imagen', e)); }, [d, tpl?.id, fmt, hero, img, pair, tick]);
  if (!d || !o || !tpl) return <PageTop title={<h2>Compartir</h2>} />;
  const photo = async () => { const b = await takePhoto(); if (!b) return false; try { setImg(await bitmap(b)); return true; } catch { toast('No pude abrir esa foto'); return false; } }, pick = async (id: string) => { buzz('tap'); if (id === 'foto' && (!img || tpl.id === 'foto') && !(await photo()) && !img) return; last.tpl[key] = id; setPicked(id); play(cv.current, { transform: ['scale(.965)', 'none'] }, S.bounce); };
  const make = async () => { setBusy(true); try { const c = await renderCard(d, o), b = await blobOf(c, fmt); if (!b) throw new Error('vacía'); return { b, n: `lightw-${d.file}-${tpl.id.replace('s-', '')}.${fmt === 'sticker' ? 'png' : 'jpg'}` }; } catch (e) { console.error(e); toast('No se pudo crear la imagen'); return null; } finally { setBusy(false); } };
  const copyText = async () => { try { await navigator.clipboard.writeText(caption); return true; } catch { return false; } }, share = async () => { const x = await make(); if (!x) return; const c = await copyText(), r = await shareFile(x.n, x.b, d.title); if (r === 'saved') toast('Imagen guardada: ya la puedes subir'); else if (r === 'shared' && c) toast('El texto quedó copiado, por si lo quieres pegar'); };
  const save = async () => { const x = await make(); if (x && (await saveFile(x.n, x.b))) toast('Imagen guardada'); }, copy = async () => { const x = await make(); if (!x) return; try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': x.b })]); toast('Sticker copiado: pégalo en tu historia'); } catch { toast('Este teléfono no deja copiar imágenes: guárdalo'); } };
  return <><PageTop title={<h2>Compartir</h2>} right={<IconButton icon="down2" label="Guardar la imagen" onClick={save} />} /><div class="body shr has-bar">
    {subs.length > 1 && <div class="chips">{subs.map((s, i) => <Chip key={i} on={i === at} onClick={() => { setAt(i); setHero(0); setText(null); setPicked(null); }}>{s.name}</Chip>)}</div>}
    <div class={cx('shr-v', fmt)}><canvas ref={cv} role="img" aria-label={`Vista previa: ${d.title}, plantilla ${tpl.name}`} /></div>
    <Thumbs d={d} list={list} on={tpl.id} fmt={fmt} o={o} tick={tick} pick={pick} />
    <Segments label="Formato" value={fmt} onChange={f => { last.fmt = f; setFmt(f); setPicked(tpl.id === 'duo' && f !== 'sticker' ? 'duo' : null); }} options={[['story', 'Historia'], ['post', 'Post'], ['square', 'Cuadrado'], ['sticker', 'Sticker']]} />
    {tpl.hero && d.heroes.length > 1 && <div class="shr-h"><h4>Número grande</h4><div class="chips wrap">{d.heroes.map((x, i) => <Chip key={x.id} on={x === h} onClick={() => setHero(i)}>{x.name}</Chip>)}</div></div>}
    {tpl.id === 'foto' && <Button wide icon="camera" onClick={() => void photo()}>{img ? 'Cambiar la foto' : 'Elegir una foto'}</Button>}
    {fmt === 'sticker' && <p class="note">Va sin fondo. Cópialo y pégalo encima de tu foto o video en la historia de Instagram.</p>}
    <button type="button" class="shr-t" onClick={async () => { const v = await prompt('Texto para acompañar', caption, { area: true, label: 'Texto', ok: 'Listo' }); if (v != null) setText(v.trim()); }}><span><small>Texto, se copia solo al compartir</small><b>{caption || 'Sin texto'}</b></span><Icon n="edit" s={20} /></button></div>
    <div class="bar on"><div class="shr-b">{fmt === 'sticker' && <Button big icon="copy" aria-label="Copiar el sticker" onClick={copy} />}<Button kind="main" big icon="share" disabled={busy} onClick={share}>Compartir</Button>{socialOn() && fmt !== 'sticker' && <Button kind="paper" big icon="gente" disabled={busy} onClick={async () => composeCard(sub.q, async () => (await make())?.b || null, img && tpl.id === 'foto' ? img : null, tpl.id === 'duo' && 'id' in sub.q ? sub.q.id : undefined)}>Comunidad</Button>}</div></div></>;
}
/** Miniaturas de verdad: cada plantilla dibujada con tus datos. */
function Thumbs({ d, list, on, fmt, o, tick, pick }: { d: Card; list: ReturnType<typeof templatesFor>; on: string; fmt: Fmt; o: Opts; tick: number; pick: (id: string) => void }) {
  const r = useRef<HTMLDivElement>(null); useEffect(() => { let off = false; (async () => { await new Promise(ok => setTimeout(ok, 60)); for (const b of r.current?.querySelectorAll<HTMLElement>('[data-t]') || []) { if (off) return; const c = await renderCard(d, { ...o, tpl: b.dataset.t! }, 0.2).catch(() => null), v = b.querySelector('canvas')!; if (off || !c) continue; v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); v.classList.add('on'); await new Promise(ok => setTimeout(ok, 0)); } })(); return () => { off = true; }; }, [d, fmt, o.hero.id, o.img, o.pair, tick]);
  useEffect(() => { r.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, [on, fmt]); return <div class={cx('ths', fmt)} ref={r}>{list.map(t => <button type="button" key={t.id} data-t={t.id} aria-pressed={t.id === on} onClick={() => pick(t.id)}><canvas />{t.id === 'foto' && !o.img && <i><Icon n="camera" s={26} /></i>}<span>{t.name}</span></button>)}</div>;
}
