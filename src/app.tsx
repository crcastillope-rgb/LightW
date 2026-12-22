/** Arranque: abre los datos, dibuja la app y conecta lo del teléfono. */
import { Component, render, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { live, start } from './data/store';
import { setupApp, setupRest } from './ui/device';
import { Button, cx, Icon, SheetTop, Toasts } from './ui/kit';
import { play, S, setupMotion } from './ui/motion';
import { close, goTab, Layers, layers, openSheet, setupNav, tab, tabDir, TABS, type Tab } from './ui/nav';
import { warm3D } from './ui/pic';
import { ExercisesScreen } from './screens/exercises';
import { MiniPlayer } from './screens/logger';
import { ProgressScreen } from './screens/progress';
import { RoutinesScreen } from './screens/routines';
import { TodayScreen } from './screens/today';

/** Evita redibujar si no cambió nada de lo que recibe. */
function memo(F: () => ComponentChildren) { return class extends Component { shouldComponentUpdate() { return false; } render() { return <F />; } }; }
const NAMES: Record<Tab, string> = { hoy: 'Hoy', rutinas: 'Rutinas', progreso: 'Progreso', ejercicios: 'Ejercicios' }, VIEW: Record<Tab, () => any> = { hoy: TodayScreen, rutinas: RoutinesScreen, progreso: ProgressScreen, ejercicios: ExercisesScreen }, scroll: Partial<Record<Tab, number>> = {};
function Screen({ t }: { t: Tab }) {
  const r = useRef<HTMLElement>(null), V = VIEW[t]; useLayoutEffect(() => { const e = r.current!; e.scrollTop = scroll[t] || 0; if (tabDir.peek()) play(e, { transform: [`translate3d(${tabDir.peek() * 46}px, 0, 0)`, 'none'], opacity: [0, 1] }, S.smooth)?.finished.then(a => a.cancel()).catch(() => {}); return () => { scroll[t] = e.scrollTop; }; }, []);
  return <main class={'screen s-' + t} ref={r} data-scroll><V /></main>;
}
function TabBar() { const i = TABS.indexOf(tab.value); return <nav class="tabs" aria-label="Secciones" style={{ '--i': i }}><i class="tb-m" />{TABS.map(t => <button type="button" aria-current={t === tab.value ? 'page' : undefined} onClick={() => goTab(t)}><Icon n={t} s={25} /><span>{NAMES[t]}</span></button>)}</nav>; }
/** Cada parte escucha solo lo suyo: marcar una serie no vuelve a dibujar las pestañas de atrás. */
const Foot = () => <div class="foot">{live.value && !layers.value.some(l => l.key === 'log' && !l.closing.value) && <MiniPlayer />}<TabBar /></div>;
function Main() { const up = layers.value.filter(l => l.kind !== 'ghost' && !l.closing.value); return <div class={cx('root', up.some(l => l.kind === 'page') && 'under')} inert={up.length > 0}><Current /><Foot /></div>; }
const Current = memo(() => <Screen t={tab.value} key={tab.value} />);
function App() { useEffect(() => { const t = setTimeout(warm3D, 3500); return () => clearTimeout(t); }, []); return <><Main /><Layers /><Toasts /></>; }
/** Se muestra una sola vez a quien viene de una versión anterior. */
const NEWS: [string, string, string][] = [['up', 'Una meta para cada serie', 'Según lo que hiciste la última vez, te dice qué peso y cuántas repeticiones intentar.'], ['bolt', 'Anotar es más rápido', 'Un botón grande marca la serie que sigue. Si cambias el peso, el teclado te muestra los discos por lado.'], ['eye', 'Toca un músculo', 'En Ejercicios, el mapa filtra por músculo. En Rutinas y Progreso muestra cuántas series recibe cada uno.'], ['back', 'El botón atrás funciona', 'Cierra lo que tengas abierto, sin salir de la app. También puedes bajar una ficha con el dedo.'], ['cal', 'Copias automáticas', 'Guarda una copia por día en el teléfono, y casi todo lo que borras se puede deshacer.']];
function showNews() { const l = openSheet(() => <><SheetTop title="LightW 2" text="Todos tus entrenos y rutinas siguen aquí. Esto es lo nuevo:" /><ul class="news" data-scroll>{NEWS.map(([i, t, x]) => <li><Icon n={i} s={24} w={2.6} /><div><b>{t}</b><span>{x}</span></div></li>)}</ul><Button kind="main" big wide onClick={() => close(l)}>Entendido</Button></>, { label: 'Novedades', key: 'news' }); }
async function boot() {
  setupMotion(); setupNav(); const el = document.getElementById('app')!;
  const slow = setTimeout(() => { const b = el.querySelector('.boot'); if (b) b.insertAdjacentHTML('beforeend', '<p>Conectando con tu cuenta…</p>'); }, 3500);
  // sin confirmar qué hay guardado no se deja entrar: así nunca se pisa nada con datos vacíos
  let old = false; try { old = (await start()).migrated; } catch (e) { console.error(e); clearTimeout(slow); el.innerHTML = '<div class="boot"><div><h2>No pude abrir tus datos</h2><p>Siguen guardados. Revisa tu conexión y vuelve a intentar.</p><button class="btn b-main big" type="button"><span>Reintentar</span></button></div></div>'; el.querySelector('button')!.onclick = () => location.reload(); return; } clearTimeout(slow); el.textContent = ''; render(<App />, el); setupRest(); setupApp(); if (old) setTimeout(showNews, 700); const q = new URLSearchParams(location.search).get('ir'); if (q) { try { history.replaceState(history.state, '', location.pathname); } catch { /* igual */ } if (TABS.includes(q as Tab)) goTab(q as Tab); else if (q === 'entrenar') { const { openLogger } = await import('./screens/logger'), { chooseRoutine } = await import('./screens/today'); if (live.value) openLogger(); else void chooseRoutine(); } }
}
void boot();
