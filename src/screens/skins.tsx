/** Vestidor: tu personaje en 3D, el generador de skins, las piezas que tienes y las que faltan, y los premios por entrenar. */
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import sheet from '../assets/skins.json';
import { COLORS, decode, encode, generate, has, key, LOCKED, pieceOf, PIECES, sameSkin, SLOT_NAMES, THEMES, type Piece, type Skin, type Slot } from '../core/skins';
import { joinY, plural } from '../core/util';
import { choices, claim, dropSkin, keepSkin, pending, persona, putSkin, skin } from '../data/persona';
import { Scene, type SceneRef } from '../games/escena';
import { copyText, shareText } from '../ui/device';
import { Button, Chip, cx, Icon, IconButton, PageTop, prompt, Segments, SheetTop, toast } from '../ui/kit';
import { buzz, play, S } from '../ui/motion';
import { close, hasKey, openPage, openSheet, useLayer } from '../ui/nav';
import { asset } from '../ui/pic';

const POS = new Map(sheet.keys.map((k, i) => [k, i])), ROWS = Math.ceil(sheet.keys.length / sheet.col);
/** Miniatura de una pieza: un cuadro de la hoja `img/skins.webp`. */
export function Piece2({ k, class: c }: { k: string; class?: string }) { const i = POS.get(k); return i == null ? <span class={cx('pz-i none', c)}><Icon n="x" s={26} /></span> : <span class={cx('pz-i', c)} style={{ backgroundImage: `url(${asset('img/skins.webp')})`, backgroundSize: `${sheet.col * 100}% ${ROWS * 100}%`, backgroundPosition: `${((i % sheet.col) / (sheet.col - 1)) * 100}% ${(Math.floor(i / sheet.col) / (ROWS - 1)) * 100}%` }} />; }
/** Los tres colores de una skin, para reconocerla de un vistazo. */
export const Swatch = ({ c }: { c: number[] }) => <span class="sw3" aria-hidden="true">{c.map(i => <i style={{ background: COLORS[i][1] }} />)}</span>;
const lvName = (p: Piece) => (p.lv === 3 ? 'De lujo' : p.lv === 2 ? 'Especial' : 'Común');

type TabId = 'gen' | Slot | 'ropa' | 'color' | 'mias'; const TABS_: [TabId, string][] = [['gen', 'Inventar'], ['head', 'Cabeza'], ['back', 'Espalda'], ['pat', 'Estampado'], ['ropa', 'Ropa'], ['color', 'Colores'], ['shoe', 'Zapatillas'], ['body', 'Cuerpo'], ['trail', 'Estela'], ['mias', 'Guardadas']];
const FIX: [string, string, (keyof Skin)[]][] = [['head', 'Cabeza', ['head']], ['back', 'Espalda', ['back']], ['color', 'Colores', ['c']], ['ropa', 'Ropa', ['top', 'low', 'pat', 'shoe']], ['body', 'Cuerpo', ['body']]];
const lastSkin = { theme: '' };
/** Pieza recién ganada, para mostrarla puesta. */
const fresh = signal<string | null>(null); let lent: Skin | null = null;
const wearing = (k: Skin, w: string | null): Skin => { const p = w ? pieceOf(w) : null; return p ? { ...k, [p.slot]: p.piece.id, ...(p.slot === 'pat' && k.top === 'nada' ? { top: 'polera', low: 'short' } : {}) } : k; }, tabOf = (w: string | null): TabId => (w ? (pieceOf(w)!.slot as TabId) : 'gen');
export function openSkins(o: { /** pieza recién ganada */ show?: string; /** la de un amigo, para probársela */ skin?: Skin } = {}) { fresh.value = o.show || null; lent = o.skin || null; if (!hasKey('skins')) openPage(() => <Skins />, { key: 'skins', cls: 'skp', label: 'Tu personaje', drag: false }); }

function Skins() {
  const [k, setK] = useState<Skin>(() => wearing(lent || skin.peek(), fresh.peek())), [tab, setTab] = useState<TabId>(() => tabOf(fresh.peek())), [old, setOld] = useState<Skin[]>([]), [fix, setFix] = useState<string[]>([]), [slot3, setSlot3] = useState<'0' | '1' | '2'>('0'), api = useRef<SceneRef | null>(null), box = useRef<HTMLDivElement>(null), P = persona.value, own = P.own, w = fresh.value;
  useEffect(() => { if (!w) return; fresh.value = null; go(wearing(k, w)); setTab(tabOf(w)); let n = 0; const t = setInterval(() => { if (api.current || ++n > 40) { clearInterval(t); api.current?.party(); } }, 250); }, [w]);
  const go = (n: Skin) => { setOld(l => [...l.slice(-19), k]); setK(n); }, miss = (['body', 'pat', 'shoe', 'head', 'back', 'trail'] as Slot[]).filter(s => !has(own, s, k[s]) && !(s === 'pat' && k.top === 'nada' && k.low !== 'larga')), worn = sameSkin(k, P.skin) && k.name === P.skin.name;
  const roll = () => { buzz('ok'); const keep: Partial<Skin> = {}; for (const [id, , f] of FIX) if (fix.includes(id)) for (const x of f) (keep as any)[x] = k[x]; const n = generate(own, Math.random, keep, lastSkin.theme); lastSkin.theme = n.theme; go(n); play(box.current, { transform: ['scale(.94)', 'none'] }, S.bounce); };
  const use = () => { putSkin(k); buzz('ok'); api.current?.party(); toast('Listo: así sales en los juegos'); }, focus: Slot | 'todo' = tab === 'gen' || tab === 'mias' || tab === 'color' ? 'todo' : tab === 'ropa' ? 'pat' : tab;
  const list = (s: Slot) => <div class="pzs">{PIECES[s].map(p => { const ok = has(own, s, p.id), on = k[s] === p.id; return <button type="button" class={cx('pz', on && 'on', !ok && 'no')} aria-pressed={on} aria-label={ok ? p.name : `${p.name}, por ganar`} onClick={() => { buzz('tap'); go({ ...k, [s]: p.id, ...(s === 'pat' && k.top === 'nada' && k.low === 'nada' ? { top: 'polera', low: 'short' } : {}) }); }}><Piece2 k={key(s, p.id)} />{!ok && <Icon n="lock" s={17} w={2.6} />}<b>{p.name}</b></button>; })}</div>;
  return <><PageTop clear title={<button type="button" class="sk-n" onClick={async () => { const n = await prompt('Nombre de la skin', k.name, { ok: 'Guardar nombre' }); if (n?.trim()) setK({ ...k, name: n.trim().slice(0, 40) }); }}><h2>{k.name}</h2><Icon n="edit" s={17} /></button>} right={<><IconButton icon="deshacer" label="Volver a la anterior" disabled={!old.length} onClick={() => { const l = old[old.length - 1]; if (l) { setOld(old.slice(0, -1)); setK(l); buzz('tap'); } }} /><IconButton icon="share" label="Pasar el código" onClick={() => openCode(k, x => go(x))} /></>} />
    <div class="sk-s" ref={box}><Scene skins={[k]} focus={focus} api={api} /></div>
    <div class="sk-p">
      <div class="chips sk-t" role="tablist" aria-label="Partes">{TABS_.map(([id, n]) => <button type="button" role="tab" aria-selected={tab === id} class={cx('chip', tab === id && 'on')} onClick={e => { buzz('tap'); setTab(id); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{n}</button>)}</div>
      <div class="sk-b" data-scroll key={tab}>
        {tab === 'gen' && <div class="sk-g">{pending.value > 0 && <button type="button" class="prz" onClick={openPrize}><Icon n="regalo" s={26} /><span><b>{plural(pending.value, 'pieza por elegir', 'piezas por elegir')}</b><small>Las ganaste entrenando</small></span><Icon n="right" s={20} /></button>}<Button kind={worn ? 'main' : 'paper'} big wide icon="dado" onClick={roll}>Inventar otra</Button><h4>Deja fijo lo que te guste</h4><div class="chips wrap">{FIX.map(([id, n]) => <Chip on={fix.includes(id)} icon={fix.includes(id) ? 'lock' : undefined} onClick={() => setFix(l => (l.includes(id) ? l.filter(x => x !== id) : [...l, id]))}>{n}</Chip>)}</div><p class="note">Tienes {own.length} de {LOCKED.length} piezas por ganar. Cada día que entrenas eliges una.</p></div>}
        {(tab === 'head' || tab === 'back' || tab === 'pat' || tab === 'shoe' || tab === 'body' || tab === 'trail') && list(tab)}
        {tab === 'ropa' && (['top', 'low'] as const).map(s => <div class="sk-g"><h4>{SLOT_NAMES[s]}</h4><div class="chips wrap">{PIECES[s].map(p => <Chip on={k[s] === p.id} onClick={() => go({ ...k, [s]: p.id })}>{p.name}</Chip>)}</div></div>)}
        {tab === 'color' && <div class="sk-g"><Segments label="Qué color" value={slot3} onChange={setSlot3} options={[['0', 'Principal'], ['1', 'Segundo'], ['2', 'Detalle']]} /><div class="cols">{COLORS.map(([n, h], i) => <button type="button" aria-label={n} title={n} aria-pressed={k.c[+slot3] === i} style={{ '--c': h }} onClick={() => { buzz('tap'); const c = [...k.c] as Skin['c']; c[+slot3] = i; go({ ...k, c }); }} />)}</div><h4>Combinaciones</h4><div class="cmbs">{THEMES.flatMap(t => t.colors).map(c => <button type="button" aria-label={joinY(c.map(i => COLORS[i][0].toLowerCase()))} aria-pressed={c.join() === k.c.join()} onClick={() => { buzz('tap'); go({ ...k, c: [...c] as Skin['c'] }); }}><Swatch c={c} /></button>)}</div></div>}
        {tab === 'mias' && (P.closet.length ? <div class="mine">{P.closet.map(x => <div class={cx('mi', sameSkin(x, k) && 'on')} key={encode(x)}><button type="button" onClick={() => { buzz('tap'); go(x); }}><Swatch c={x.c} /><span><b>{x.name}</b><small>{joinY([x.head, x.back].map((id, i) => PIECES[i ? 'back' : 'head'].find(p => p.id === id)!).filter(p => p.id !== 'nada').map(p => p.name)) || 'Sin accesorios'}</small></span></button><IconButton icon="trash" label={`Borrar ${x.name}`} s={20} onClick={() => { dropSkin(x); toast('Skin borrada', 'Deshacer', () => keepSkin(x)); }} /></div>)}</div> : <p class="note sk-g">Cuando te guste una, tócala con «Guardar» y queda aquí. También puedes escribir el código de un amigo.</p>)}
      </div>
    </div>
    <div class="bar on sk-f">{miss.length > 0 ? <p><Icon n="lock" s={19} w={2.6} /><span>{`Te falta ganar ${joinY(miss.map(s => PIECES[s].find(p => p.id === k[s])!.name.toLowerCase()))}. Así se vería.`}</span></p> : <div class="row two"><Button big icon="percha" onClick={() => { const isNew = keepSkin(k); buzz('ok'); toast(isNew ? 'Guardada en tu clóset' : 'Ya estaba en tu clóset'); }}>Guardar</Button><Button big kind="main" disabled={worn} onClick={use}>{worn ? 'La llevas puesta' : 'Usar esta'}</Button></div>}</div></>;
}

/** Código de la skin: para pasarla o para ponerse la de un amigo. */
function openCode(k: Skin, on: (x: Skin) => void) {
  const c = encode(k), l = openSheet(() => <><SheetTop title="Código de la skin" text="Quien lo escriba en su vestidor ve la misma. Para usarla necesita tener sus piezas." /><p class="code">{c}</p><div class="row two"><Button big onClick={async () => { if (await copyText(c)) toast('Código copiado'); }}>Copiar</Button><Button big kind="main" onClick={() => void shareText(`Mi skin en LightW, «${k.name}»: ${c}`)}>Compartir</Button></div><Button big wide kind="ghost" onClick={async () => { const t = await prompt('Escribe el código', '', { placeholder: 'LW-00000-000000', ok: 'Ver skin' }); if (!t) return; const x = decode(t); if (!x) { toast('Ese código no calza. Revisa que esté completo.'); return; } close(l); on(x); }}>Tengo el código de un amigo</Button></>, { label: 'Código de la skin' });
}

/** Premio por entrenar: eliges una de tres. Sin sorteo: se ve todo antes, y cerrar no cambia las opciones. */
export function openPrize() { openPage(() => <Prize />, { key: 'prize', cls: 'pzp', label: 'Elige una pieza', drag: false }); }
function Prize() {
  const layer = useLayer(), L = choices.value, [on, setOn] = useState<string | null>(null), n = pending.value, sel = on && L.includes(on) ? pieceOf(on) : null;
  if (!L.length) return <><PageTop icon="x" /><div class="body"><div class="empty"><h3>No te queda ninguna por elegir</h3><p>Cada día que entrenas ganas una pieza. Cumplir tu semana y las tres misiones te da otra.</p><Button onClick={() => close(layer!)}>Volver</Button></div></div></>;
  return <><PageTop icon="x" /><div class="body pz-b"><h1>Elige una pieza</h1><p class="lead">{n > 1 ? `Te quedan ${n} por elegir. Las que no elijas ahora vuelven a salir más adelante.` : 'Las que no elijas ahora vuelven a salir más adelante.'}</p><div class="pz3">{L.map((x, i) => { const p = pieceOf(x)!; return <button type="button" key={x} class={cx('pzc', 'l' + (p.piece.lv || 1), on === x && 'on', on && on !== x && 'dim')} style={{ '--d': i * 90 + 'ms' }} aria-pressed={on === x} onClick={() => { buzz('tap'); setOn(x); }}><Piece2 k={x} /><b>{p.piece.name}</b><small>{SLOT_NAMES[p.slot]}, {lvName(p.piece).toLowerCase()}</small></button>; })}</div></div><div class="pz-s"><Scene skins={[wearing(skin.value, on)]} focus={sel ? sel.slot : 'todo'} /></div>
    <div class="bar on"><Button kind="main" big wide disabled={!sel} onClick={() => { claim(on!); buzz('ok'); close(layer!); setTimeout(() => openSkins({ show: on! }), 260); }}>{sel ? `Quedarme con ${sel.piece.name.toLowerCase()}` : 'Toca la que más te guste'}</Button></div></>;
}
/** Para ofrecer el premio desde otras pantallas. */
export const PrizeCard = ({ text }: { text?: string }) => (pending.value > 0 ? <button type="button" class="prz" onClick={openPrize}><Icon n="regalo" s={28} /><span><b>{pending.value > 1 ? `Elige ${pending.value} piezas para tu personaje` : 'Elige una pieza para tu personaje'}</b><small>{text || 'Las ganaste entrenando'}</small></span><Icon n="right" s={20} /></button> : null);
