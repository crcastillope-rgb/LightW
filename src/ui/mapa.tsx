/** Mapa 3D dentro de una pantalla. Se baja recién la primera vez que se abre uno; si no se puede, queda el trazo dibujado y la ruta se mide igual. */
import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { unline, type Pt, type Sport } from '../ruta/calc';
import { offline, tile } from '../ruta/datos';
import type { Api, LL, Opts } from '../ruta/mapa';
import type { Look } from '../ruta/estilo';
import { MAP_BY } from '../ruta/texto';
import { sun } from '../ruta/calc';
import { patchProfile, profile } from '../data/store';
import { Curves } from './curvas';
import { inClaude } from './device';
import { cx, SheetTop, toast } from './kit';
import { openSheet } from './nav';
import { calm } from './motion';
import { asset } from './pic';
export type { Api, LL, Look };

type Mod = typeof import('../ruta/mapa'); let mod: Promise<Mod> | null = null;
const load = () => (mod ||= import(/* @vite-ignore */ asset('mapa.js')).catch(e => { mod = null; throw e; }) as Promise<Mod>);
export const warmMap = () => { if (!inClaude) load().catch(() => {}); };
/** El dibujo que toca: el que eligió la persona o, si no eligió, claro de día y oscuro de noche. */
export function lookNow(p?: { lat: number; lon: number } | null, t = Date.now()): Look { const l = profile.value.route?.look; if (l) return l; if (p) { const s = sun(t, p.lat, p.lon); if (s) return t > s.rise - 18e5 && t < s.set + 18e5 ? 'dia' : 'noche'; } const h = new Date(t).getHours(); return h >= 7 && h < 20 ? 'dia' : 'noche'; }
/** Se cayó el mapa por falta de internet y no hay nada guardado de ese lugar. */
export const bare = signal(false);

export function MapView({ at, zoom, look, deep, still, pic, class: c, onReady, onMove, onLook, children }: { /** lo que se ve mientras el mapa carga; sin foto, curvas de nivel */ pic?: string | null; at?: LL; zoom?: number; look: Look; deep?: boolean; still?: boolean; class?: string; onReady: (a: Api) => void; onMove?: () => void; /** no llegó la foto satelital: se volvió al dibujo claro */ onLook?: () => void; children?: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null), api = useRef<Api | null>(null), [st, set] = useState<'load' | 'on' | 'fail'>('load'), [wait, setWait] = useState(true); useEffect(() => { if (st !== 'on') return; const t = setTimeout(() => setWait(false), 1000); return () => clearTimeout(t); }, [st]);
  useEffect(() => {
    let off = false, ro: ResizeObserver | null = null; if (inClaude) { set('fail'); return; }
    void (async () => { try { const M = await load(); await document.fonts?.load?.('700 20px Archivo').catch(() => {}); if (off) return; const o: Opts = { base: asset(''), tile: (k, z, x, y, s) => tile(k, z, x, y, s), look, at, zoom, deep, still, calm: calm(), onMove, onLook: () => { toast(offline.peek() ? 'Sin internet no se ve la foto satelital' : 'No hay foto satelital de este lugar'); patchProfile({ route: { ...profile.peek().route, look: undefined } }); onLook?.(); } }; const a = M.createMap(box.current!, o); api.current = a; ro = new ResizeObserver(() => a.size()); ro.observe(box.current!); onReady(a); await Promise.race([a.up, new Promise(ok => setTimeout(ok, 4000))]); if (!off) set('on'); } catch (e) { console.error('mapa', e); if (!off) set('fail'); } })();
    return () => { off = true; ro?.disconnect(); api.current?.destroy(); api.current = null; };
  }, []);
  useEffect(() => { void api.current?.dress(look); }, [look]);
  return <div class={cx('mpa', c, 'mpa-' + look, st)} data-nodrag>{wait && <div class="mpa-w">{pic ? <img src={pic} alt="" /> : <Curves seed={11} n={16} />}</div>}<div class="mpa-c" ref={box} />{st === 'fail' && <p class="mpa-no">No pude abrir el mapa. La ruta se mide igual.</p>}{st === 'on' && offline.value && <p class="mpa-off">Sin internet: se ve lo que tienes guardado</p>}<button type="button" class="mpa-cr" onClick={() => openMapCredits()}>{MAP_BY}</button>{children}</div>;
}

const A = ({ h, t }: { h: string; t: string }) => <a href={h} target="_blank" rel="noopener noreferrer">{t}</a>;
/** De dónde sale el mapa. Va aquí y en Ajustes, Créditos. */
export const MapCredits = () => <><p>Calles, senderos y nombres: © colaboradores de <A h="https://www.openstreetmap.org/copyright" t="OpenStreetMap" />, licencia ODbL, con el esquema de <A h="https://openmaptiles.org/" t="OpenMapTiles" /> y servidos por <A h="https://openfreemap.org/" t="OpenFreeMap" />. ¿Falta un sendero? Cualquiera puede agregarlo en OpenStreetMap.</p><p>Relieve y fotos satelitales: © <A h="https://mapterhorn.com/attribution" t="Mapterhorn" />, con datos de Copernicus, el programa europeo de observación de la Tierra: relieve GLO-30, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, y fotos Sentinel-2 modificadas.</p></>;
const openMapCredits = () => openSheet(() => <><SheetTop title="De dónde sale el mapa" /><div class="cred" data-scroll><MapCredits /></div></>, { label: 'De dónde sale el mapa' });

/** `part` = se cortó la señal y al mapa le faltan pedazos. */
export type Shot3D = Blob & { part?: boolean };
/** Foto del mapa con la ruta entera, hecha fuera de la pantalla. null si no hay mapa que mostrar. */
export async function mapShot(pts: Pt[], o: { w: number; h: number; look: Look; ratio?: number; deep?: boolean; ends?: boolean; pad?: number | { top: number; bottom: number; left: number; right: number } }): Promise<Shot3D | null> {
  if (inClaude || pts.length < 2) return null; const M = await load(); await document.fonts?.load?.('700 20px Archivo').catch(() => {}); const el = document.createElement('div'); el.style.cssText = `position:fixed;left:-9999px;top:0;width:${o.w}px;height:${o.h}px`; document.body.append(el); let a: Api | null = null, bad = 0; const miss = (e: Error & { code?: number }) => { if (e.name !== 'AbortError' && (!e.code || e.code >= 429)) bad++; throw e; };
  try { a = M.createMap(el, { base: asset(''), tile: (k, z, x, y, s) => tile(k, z, x, y, s).catch(miss), look: o.look, deep: o.deep, ratio: o.ratio, still: true, calm: true, at: pts[pts.length >> 1], zoom: 12 }); await Promise.race([a.up, new Promise((_, no) => setTimeout(() => no(new Error('tarde')), 12000))]); a.trace(pts); const all = () => a!.fit(pts, o.pad ?? { top: Math.round(o.h * 0.2), bottom: Math.round(o.h * 0.14), left: 36, right: 36 }, 0); all(); if (o.ends !== false) a.dots(pts[0], pts[pts.length - 1]); await a.idle(12000); if (o.deep) { all(); await a.idle(6000); } if (offline.peek() && !(await a.painted())) return null; const b: Shot3D | null = await a.photo(); if (b && bad) b.part = true; return b; } catch (e) { console.warn('foto del mapa', e); return null; } finally { a?.destroy(); el.remove(); }
}

/** Trazo de una ruta, sin mapa: para listas, tarjetas e imágenes. */
export function Trace({ line, pts, w = 56, h = 56, pad = 6, k = 3, class: c, ends = true }: { line?: string; pts?: { lat: number; lon: number }[]; w?: number; h?: number; pad?: number; k?: number; class?: string; ends?: boolean }) {
  const l = pts || (line ? unline(line) : []); if (l.length < 2) return <svg class={cx('trz', c)} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" />; const p = project(l, w, h, pad), z = p[p.length - 1]; return <svg class={cx('trz', c)} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><path d={'M' + p.map(q => q.map(x => x.toFixed(1)).join(' ')).join('L')} fill="none" stroke="currentColor" stroke-width={k} stroke-linecap="round" stroke-linejoin="round" />{ends && <><circle cx={p[0][0]} cy={p[0][1]} r={k * 1.15} class="a" /><circle cx={z[0]} cy={z[1]} r={k * 1.3} class="b" /></>}</svg>;
}
/** Lleva un recorrido a un recuadro, sin deformarlo. */
export function project(l: { lat: number; lon: number }[], w: number, h: number, pad = 0): [number, number][] { const cos = Math.cos((l[0].lat * Math.PI) / 180), X = l.map(p => p.lon * cos), Y = l.map(p => -p.lat), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.min((w - pad * 2) / Math.max(1e-9, x1 - x0), (h - pad * 2) / Math.max(1e-9, y1 - y0)), dx = (w - (x1 - x0) * s) / 2, dy = (h - (y1 - y0) * s) / 2; return X.map((x, i) => [dx + (x - x0) * s, dy + (Y[i] - y0) * s]); }
export type { Pt, Sport };
