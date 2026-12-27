/** Comida: conecta el registro de ingesta (src/food/ingesta.js) con los entrenos, las rutinas y las medidas de LightW. */
import { effect, signal, untracked } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { BASE } from '../core/agua';
import { soft } from '../core/exercises';
import { isWork } from '../core/stats';
import type { BodyEntry, SetData } from '../core/types';
import { DAY, dayKey, fmt0, keyDate, median, plural, sum, weekday } from '../core/util';
import { linkWater, waterBase, waterFromFood, waterPast } from '../data/agua';
import { body, ex, index, isSoft, profile, removeBody, routineList, saveBody } from '../data/store';
import { crearIngesta, type Ingesta, type Resumen, type TipoDia } from '../food/ingesta.js';
import { Icon, PageTop, Section, toast } from '../ui/kit';
import { close, openGhost, openPage } from '../ui/nav';

/** Los colores de LightW dentro del registro: papel es lo ya comido, coral lo que se toca. */
const COLORS = { bg: '#160c1f', campo: '#22142f', campo2: '#573d70', ink: '#f6effc', mut: '#b9a8cb', raya: '#3b2850', pan: '#22142f', cuesco: '#ff5364', sobre: '#1a0a16', piel: '#f6effc', pulpa: '#432c5a', pulpa2: '#8f6bff', ok: '#8fc654', okx: '#a8db74', okt: '#26331c', av: '#ffa24d', avx: '#ffbe85', avt: '#41260f', mal: '#ff7d62', malx: '#ff9f8a', malt: '#4a1d22', sm: '#1a0a16', barra: '#37224b', bartx: '#f6effc' };

// ---- lo que LightW ya sabe ----
type Done = { items: { ex: string; sets: SetData[] }[] };
const KIND: Record<string, TipoDia> = { piernas: 'pierna', pecho: 'pecho', espalda: 'espalda', hombros: 'brazos', brazos: 'brazos' };
/** Qué se entrena: el grupo con más series. Con un cuarto o más de piernas, sin que sean la mayoría, es cuerpo completo. */
function kind(l: Done[]): TipoDia | null {
  const n: Record<string, number> = {}; let cardio = 0; for (const w of l) for (const i of w.items) { const g = ex(i.ex).group, k = KIND[g], s = i.sets.filter(isWork).length; if (k) n[k] = (n[k] || 0) + s; else if (g === 'cardio') cardio += s; }
  const all = sum(Object.values(n)), leg = (n.pierna || 0) / all; if (!all) return cardio ? 'cardio' : null; if (leg >= 0.6) return 'pierna'; if (leg >= 0.25) return 'completo';
  return Object.entries(n).filter(x => x[0] !== 'pierna').sort((a, b) => b[1] - a[1])[0][0] as TipoDia;
}
/** Un día: lo que entrenaste o, si todavía no, la rutina que toca. Sin rutinas con día fijo no opina. */
function dayKind(d: string): TipoDia | null {
  const ix = index.value, w = ix.days.get(d), did = w && kind(w), fixed = routineList.value.some(r => r.days.length > 0 && r.items.length > 0 && !isSoft(r)); if (did) return did; if (!fixed) return null;
  if (d < dayKey(Date.now())) return ix.list.length && d >= dayKey(ix.list[ix.list.length - 1].start) ? 'descanso' : null;
  const k = weekday(keyDate(d)), due = routineList.value.filter(r => r.days.includes(k) && r.items.length && !isSoft(r)).sort((a, b) => (ix.lastOf.get(a.id) || 0) - (ix.lastOf.get(b.id) || 0)); return kind(due.slice(0, 1)) || 'descanso';
}
/** Cómo va la fuerza: tu mejor marca de las últimas 2 semanas contra la de las 4 anteriores, ejercicio por ejercicio. */
function strength() {
  const now = Date.now(), a = now - 14 * DAY, b = a - 28 * DAY, l: number[] = []; for (const [id, es] of index.value.byEx) { const e = ex(id); if (soft(e) || (e.metric !== 'weight' && e.metric !== 'body')) continue; const top = (x: number, y: number) => Math.max(0, ...es.filter(s => s.t >= x && s.t < y).map(s => s.score)), n = top(a, now), o = top(b, a); if (n && o) l.push(n / o); }
  if (l.length < 3) return null; const k = median(l); return k > 1.01 ? 'sube' : k < 0.98 ? 'baja' : 'igual';
}
/** Peso y cintura viven solo en las medidas de LightW: el registro los lee y los escribe ahí. */
function keep(d: string, m: { peso?: number | null; cintura?: number | null }) {
  const e: BodyEntry = { ...body.peek().find(x => x.d === d), d }; if ('peso' in m) e.kg = m.peso ?? undefined; if ('cintura' in m) e.waist = m.cintura ?? undefined;
  if (Object.entries(e).some(([k, v]) => k !== 'd' && v != null)) saveBody(e); else removeBody(d);
}

// ---- el registro ----
const food = signal<Resumen | null | undefined>(undefined); let reg: Ingesta | null = null;
/** Se crea una sola vez y sigue vivo aunque la página se cierre. */
export function ingesta(): Ingesta {
  if (reg) return reg; const last = (k: 'kg' | 'waist' | 'fat') => [...body.peek()].reverse().find(x => x[k])?.[k];
  const r = (reg = crearIngesta({
    // el margen evita que la barra salte hacia arriba al llegar al final de la página; la sombra plana tapa lo que se asomaba entre la barra y los botones del teléfono
    tema: 'oscuro', colores: COLORS, css: '.raiz { zoom: .92 } #tabs { margin-top: -78px; box-shadow: 0 44px 0 12px var(--bg) }', perfil: { nombre: profile.peek().name, peso: last('kg'), cintura: last('waist'), grasa: last('fat') }, tipoDia: dayKind, fuerza: strength, medidas: () => body.value.map(x => ({ f: x.d, peso: x.kg, cintura: x.waist })), alMedir: keep,
    hoja: shut => { const l = openGhost(shut); return () => { if (l) close(l); }; }, alCambiar: s => { food.value = s; if (s) waterFromFood(s.agua, s.fecha); },
  }));
  // el agua es una sola: lo que se anota aquí aparece en Hoy, y al revés
  linkWater({ read: () => (r.lista ? r.resumen(dayKey(Date.now()))?.agua ?? null : null), write: (day, ml) => { if (r.lista) r.cargar({ app: 'registro-ingesta', v: 2, cfg: {}, dias: { [day]: { it: {}, m: { agua: { v: ml || null, u: Date.now() } } } } } as any); } }); sex(r); if (food.peek()) waterFromFood(food.peek()!.agua, food.peek()!.fecha);
  // si cambian los entrenos, las rutinas o las medidas, el día se vuelve a calcular
  let first = true; effect(() => { index.value; routineList.value; body.value; if (first) { first = false; return; } untracked(() => { r.refrescar(); sex(r); }); }); return r;
}
/** La meta de agua parte de lo que dice el perfil de Comida; y la primera vez se traen los días que ya estaban anotados allá. */
let past = false; function sex(r: Ingesta) { try { const d: any = r.lista ? r.respaldo() : null, x = d?.cfg?.r?.perfil?.v?.sexo; if (x) waterBase.value = x === 'f' ? 1600 : BASE; if (d && !past) { past = true; waterPast(Object.fromEntries(Object.entries(d.dias || {}).map(([k, q]: any) => [k, q?.m?.agua?.v]))); } } catch { /* sin perfil todavía */ } }
const load = (f: any) => { past = false; const n = ingesta().cargar(f); sex(ingesta()); return n; };
/** El respaldo de LightW lleva también la comida, en un campo aparte que las versiones anteriores ignoran. */
export const withFood = (text: string) => (ingesta().lista ? JSON.stringify({ ...JSON.parse(text), ingesta: ingesta().respaldo() }) : text);
export function restoreFood(text: string) { const f = JSON.parse(text).ingesta; if (f) try { load(f); } catch { toast('No pude leer las comidas de ese respaldo'); } }
/** Un respaldo de la app «Registro de ingesta» sola también se puede cargar desde Ajustes. */
export function onlyFood(text: string) { if (JSON.parse(text)?.app !== 'registro-ingesta') return false; toast(`Listo: ${plural(load(text), 'día', 'días')} de comidas`); return true; }

function FoodPage() { const r = useRef<HTMLDivElement>(null); useLayoutEffect(() => { const e = ingesta().el; r.current!.append(e); return () => e.remove(); }, []); return <><PageTop title={<h2>Comida</h2>} /><div class="fd-p" ref={r} /></>; }
export function openFood(from?: Element | null, add?: boolean) { openPage(() => <FoodPage />, { key: 'comida', label: 'Comida', from, drag: false }); if (add) setTimeout(() => ingesta().agregar(), 320); }

/** Tarjeta de Hoy: cuánto queda por comer. Con `quiet` aparece solo si ya hay registro. */
export function FoodCard({ quiet }: { quiet?: boolean }) {
  useEffect(() => void ingesta(), []); const r = food.value; if (quiet && !r) return null; const left = r ? r.metaKcal - Math.round(r.kcal) : 0, p = r ? Math.min(1, r.proteina / r.metaProteina) : 0;
  return <Section title="Comida"><div class="fd"><button type="button" class="fd-b" data-card onClick={q => openFood(q.currentTarget.closest('.fd'))}>{r ? <><b>{left >= 0 ? `Te quedan ${fmt0(left)}\u00a0kcal` : `Te pasaste por ${fmt0(-left)}\u00a0kcal`}</b><i style={{ '--w': `${Math.round(p * 100)}%` }} /><small>{fmt0(r.proteina)} de {fmt0(r.metaProteina)} g de proteína</small></> : r === null && <><b>Anota lo que comes</b><small>Calcula tus calorías y tu proteína según lo que entrenas.</small></>}</button>{r && <button type="button" class="rc-go" aria-label="Agregar comida" onClick={q => openFood(q.currentTarget.closest('.fd'), true)}><Icon n="plus" s={23} w={2.8} /></button>}</div></Section>;
}
