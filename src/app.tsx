/** Arranque: abre los datos, dibuja la app y conecta lo del teléfono. */
import { Component, render, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { live, patchProfile, profile, routines, start, workouts } from './data/store';
import { watchWater, waterPrefs } from './data/agua';
import { pourGlass } from './screens/agua';
import { startPersona } from './data/persona';
import { setupApp, setupRest, setupWater, tellWater } from './ui/device';
import { Button, cx, Icon, SheetTop, toast, toastOn, Toasts } from './ui/kit';
import { loadMe, me, ping, unread } from './social/state';
import { play, S, setupMotion } from './ui/motion';
import { close, goTab, Layers, layers, openSheet, setupNav, tab, tabDir, TABS, topLayer, type Tab } from './ui/nav';
import { warm3D } from './ui/pic';
import { CommunityScreen, side, socialOn } from './screens/community';
import { ExercisesScreen } from './screens/exercises';
import { addFrom } from './screens/liga';
import { MiniPlayer } from './screens/logger';
import { invited, keepInvite, openJoin } from './screens/people';
import { ProgressScreen } from './screens/progress';
import { RoutinesScreen } from './screens/routines';
import { TodayScreen } from './screens/today';

/** Evita redibujar si no cambió nada de lo que recibe. */
function memo(F: () => ComponentChildren) { return class extends Component { shouldComponentUpdate() { return false; } render() { return <F />; } }; }
const NAMES: Record<Tab, string> = { hoy: 'Hoy', rutinas: 'Rutinas', gente: socialOn() ? 'Comunidad' : 'Ranking', progreso: 'Progreso', ejercicios: 'Ejercicios' }, VIEW: Record<Tab, () => any> = { hoy: TodayScreen, rutinas: RoutinesScreen, gente: CommunityScreen, progreso: ProgressScreen, ejercicios: ExercisesScreen }, scroll: Partial<Record<Tab, number>> = {};
function Screen({ t }: { t: Tab }) {
  const r = useRef<HTMLElement>(null), V = VIEW[t]; useLayoutEffect(() => { const e = r.current!; e.scrollTop = scroll[t] || 0; if (tabDir.peek()) play(e, { transform: [`translate3d(${tabDir.peek() * 46}px, 0, 0)`, 'none'], opacity: [0, 1] }, S.smooth)?.finished.then(a => a.cancel()).catch(() => {}); return () => { scroll[t] = e.scrollTop; }; }, []);
  return <main class={'screen s-' + t} ref={r} data-scroll><V /></main>;
}
function TabBar() { const i = TABS.indexOf(tab.value); return <nav class="tabs" aria-label="Secciones" style={{ '--i': i, '--n': TABS.length }}><i class="tb-m" />{TABS.map(t => <button type="button" aria-current={t === tab.value ? 'page' : undefined} onClick={() => goTab(t)}><Icon n={t} s={25} />{t === 'gente' && unread.value > 0 && <u />}<span>{NAMES[t]}</span></button>)}</nav>; }
/** Cada parte escucha solo lo suyo: marcar una serie no vuelve a dibujar las pestañas de atrás. */
const Foot = () => <div class="foot">{live.value && !layers.value.some(l => l.key === 'log' && !l.closing.value) && <MiniPlayer />}<TabBar /></div>;
function Main() { const up = layers.value.filter(l => l.kind !== 'ghost' && !l.closing.value); return <div class={cx('root', up.some(l => l.kind === 'page') && 'under')} inert={up.length > 0}><Current /><Foot /></div>; }
const Current = memo(() => <Screen t={tab.value} key={tab.value} />);
function App() { useEffect(() => { const t = setTimeout(warm3D, 3500); return () => clearTimeout(t); }, []); return <><Main /><Layers /><Toasts /></>; }
/** Se muestra una sola vez a quien viene de una versión anterior. */
const EDITION = '4.2';
const NEWS42: [string, string, string][] = [['gota', 'Agua', 'Un botón en Hoy para sumar cada vaso, tu meta del día, avisos y unos sorbos entre series. Con una guía de lo que se sabe y lo que no.'], ['g-corre', 'Corre: viene la tía', 'Cada choque la acerca. Si chocas mucho te alcanza, te abraza y te llena de besos.'], ['g-salta', 'Trampolín', 'Mantén apretado para dar mortales y suelta a tiempo para caer parado. Mientras mejor caes, más alto subes.'], ['g-penal', 'Penales', 'Dibuja el tiro con el dedo, con curva y todo. El arquero aprende hacia dónde pateas.'], ['g-quemada', 'Quemadas', 'Esquiva, agáchate, salta y devuélveles la pelota.']];
const NEWS41: [string, string, string][] = [['ejercicios', '77 ejercicios más', 'Ahora son 151, todos animados: pesa rusa, barra hexagonal, remo en máquina, burpees y los que más se usan en el gimnasio y faltaban.'], ['flag', 'Cuello', 'Se suma al mapa del cuerpo, con cinco ejercicios y una guía corta para partir sin lesionarte. Está en Ejercicios.'], ['link', '¿Ya habías creado alguno?', 'Si ahora viene en LightW, en Ejercicios puedes juntarlo con el nuevo sin perder tu historial.']];
const NEWS4: [string, string, string][] = [['ejercicios', 'Los movimientos, hechos de nuevo', 'Pies firmes, pesos equilibrados, manos en el agarre y máquinas que se mueven. Se suma el curl inclinado con mancuernas.'], ['percha', 'Tu personaje', 'Invéntale una skin con un toque y úsala en los juegos. Por cada día que entrenas eliges una pieza nueva.'], ['trophy', 'Ranking con tus amigos', 'Se pasan la semana con un enlace y compiten por puntos. Sin crear cuentas.'], ['flag', 'Puntos y misiones', 'Tu semana vale hasta 1.000 puntos: cumplir tu meta, volver a tiempo del descanso y tres misiones.'], ['camera', 'Antes y después', 'Una foto al llegar y otra al salir, con las dos cámaras. Quedan solo en tu teléfono.'], ['juego', 'Corre con consecuencias', 'Si chocas te sale guata y corres más lento, hasta que la bajas juntando discos.'], ['scale', 'Kilos o libras', 'Elige la unidad en Ajustes, o cámbiala solo en un ejercicio desde el teclado.'], ['note', 'Comida', 'Anota lo que comes y compáralo con lo que entrenas ese día. La encuentras en Hoy.']];
const NEWS3 = (): [string, string, string][] => [['juego', 'Juega mientras descansas', 'Los juegos duran lo mismo que tu descanso y te devuelven a tu serie a tiempo. Toca «Jugar» cuando descansas.'], ...(socialOn() ? [['gente', 'Comunidad', 'Comparte entrenos, récords y objetivos con la gente que invites. Tú decides quién te ve.'] as [string, string, string]] : []), ['flag', 'Objetivos', 'Elige un peso, unas repeticiones o un tiempo por alcanzar y mira cuánto te falta.'], ['share', 'Imágenes nuevas para compartir', 'Seis plantillas y cinco stickers, con tu foto, tu semana o tu mes.'], ['camera', 'Foto del entreno', 'Sácala durante el descanso, sin salir de la app. Queda solo en tu teléfono.'], ['ejercicios', 'Espalda y postura', 'Siete ejercicios nuevos y una rutina de 20 minutos, con sus fuentes y cuándo conviene consultar. Está en Rutinas, en los planes listos.'], ['timer', 'Cronómetro para aguantar', 'En la plancha y los estiramientos cuenta solo, avisa el cambio de lado y marca la serie.']];
const NEWS2: [string, string, string][] = [['up', 'Una meta para cada serie', 'Según lo que hiciste la última vez, te dice qué peso y cuántas repeticiones intentar.'], ['bolt', 'Anotar es más rápido', 'Un botón grande marca la serie que sigue. Si cambias el peso, el teclado te muestra los discos por lado.'], ['eye', 'Toca un músculo', 'En Ejercicios, el mapa filtra por músculo. En Rutinas y Progreso muestra cuántas series recibe cada uno.'], ['back', 'El botón atrás funciona', 'Cierra lo que tengas abierto, sin salir de la app. También puedes bajar una ficha con el dedo.'], ['cal', 'Copias automáticas', 'Guarda una copia por día en el teléfono, y casi todo lo que borras se puede deshacer.']];
/** Recordatorio de agua dentro de la app: espera a que no haya otro mensaje ni una hoja abierta. */
function thirsty() { if (toastOn() || topLayer.peek()?.kind === 'sheet') { setTimeout(thirsty, 5000); return; } if (!live.peek()) toast('Hora de tomar agua', 'Tomé un vaso', () => void pourGlass(waterPrefs.peek().cup, true)); }
function showNews(from: string | undefined, old: boolean) { const l = openSheet(() => <><SheetTop title={`LightW ${EDITION}`} text="Todos tus entrenos y rutinas siguen aquí. Esto es lo nuevo:" /><ul class="news" data-scroll>{[...NEWS42, ...(from === '4.1' ? [] : NEWS41), ...(from === '4' || from === '4.1' ? [] : NEWS4), ...(['3', '4', '4.1'].includes(from || '') ? [] : NEWS3()), ...(old ? NEWS2 : [])].map(([i, t, x]) => <li><Icon n={i} s={24} w={2.6} /><div><b>{t}</b><span>{x}</span></div></li>)}</ul><Button kind="main" big wide onClick={() => close(l)}>Entendido</Button></>, { label: 'Novedades', key: 'news' }); }
async function boot() {
  setupMotion(); setupNav(); const el = document.getElementById('app')!;
  const slow = setTimeout(() => { const b = el.querySelector('.boot'); if (b) b.insertAdjacentHTML('beforeend', '<p>Conectando con tu cuenta…</p>'); }, 3500);
  // sin confirmar qué hay guardado no se deja entrar: así nunca se pisa nada con datos vacíos
  let old = false; try { old = (await start()).migrated; } catch (e) { console.error(e); clearTimeout(slow); el.innerHTML = '<div class="boot"><div><h2>No pude abrir tus datos</h2><p>Siguen guardados. Revisa tu conexión y vuelve a intentar.</p><button class="btn b-main big" type="button"><span>Reintentar</span></button></div></div>'; el.querySelector('button')!.onclick = () => location.reload(); return; } clearTimeout(slow); el.textContent = ''; startPersona(); render(<App />, el); setupRest(); setupApp(); setupWater(); watchWater(() => tellWater(thirsty)); if (profile.value.seen !== EDITION) { const from = profile.value.seen, used = old || Object.keys(workouts.value).length > 0 || Object.keys(routines.value).length > 0; patchProfile({ seen: EDITION }); if (used) setTimeout(() => showNews(from, old), 700); } const u = new URLSearchParams(location.search), q = u.get('ir'), inv = u.get('invita'), liga = u.get('liga'), rank = () => { side.value = 'ranking'; goTab('gente'); }; addEventListener('lw-ranking', rank); if (liga) { rank(); setTimeout(() => { if (!addFrom('liga=' + liga)) toast('Ese enlace del ranking llegó cortado. Pídelo de nuevo'); }, 600); } if (q || inv || liga) try { history.replaceState(history.state, '', location.pathname); } catch { /* igual */ }
  if (socialOn()) { if (inv) { keepInvite(inv); goTab('gente'); } void loadMe().then(() => { if (inv && !me.value && invited()) openJoin(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) void ping(); }); } if (q) { if (TABS.includes(q as Tab)) goTab(q as Tab); else if (q === 'entrenar') { const { openLogger } = await import('./screens/logger'), { chooseRoutine } = await import('./screens/today'); if (live.value) openLogger(); else void chooseRoutine(); } }
}
void boot();
