// Puntos, misiones, premios, skins y ranking entre amigos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/core/exercises';
import { cleanProfile, merge, toData, makeBackup, readBackup } from '../src/core/migrate';
import { cardOf, cleanPersona, earned, joinPersona, missionsOf, newPersona, offer, packCard, pendingOf, pointsOf, putCard, readCard, weekRaw, type League } from '../src/core/motiva';
import { CLASSIC, cleanSkin, COLORS, decode, encode, generate, has, LOCKED, lookOf, PIECES, sameSkin, seeded, SLOTS, THEMES, type Skin } from '../src/core/skins';
import { buildIndex } from '../src/core/stats';
import { emptyData, type RestLog, type Workout } from '../src/core/types';
import { addDays, dayKey, startOfWeek } from '../src/core/util';

const ex = (id: string) => resolve(id, {}), NOW = new Date(2026, 5, 20, 20).getTime(), MON = startOfWeek(NOW);
const rest = (ok: number, bad = 0, reto = 0): RestLog[] => [...Array.from({ length: ok }, (_, i) => ({ late: 3, ...(i < reto ? { reto: true, g: 'corre' as const } : {}) })), ...Array.from({ length: bad }, () => ({ late: 90 }))];
const W = (id: string, day: number, o: Partial<Workout> = {}, kg = 60): Workout => ({ id, name: 'x', start: addDays(MON, day) + 18 * 36e5, end: addDays(MON, day) + 19 * 36e5, done: 1, items: [{ ex: 'bench', sets: Array.from({ length: 4 }, () => ({ kind: 'normal' as const, kg, reps: 8 })) }, { ex: 'bb_row', sets: Array.from({ length: 3 }, () => ({ kind: 'normal' as const, kg, reps: 8 })) }], ...o });
const ix = (l: Workout[]) => buildIndex(Object.fromEntries(l.map(w => [w.id, w])), ex, 80);

test('puntos: cumplir la meta propia vale igual para todos y pasarse no suma', () => {
  const p = (n: number, goal: number) => { const I = ix(Array.from({ length: n }, (_, i) => W('w' + i, i))), r = weekRaw(I, NOW); return pointsOf(r, goal, missionsOf(I, ex, goal, NOW)); };
  assert.equal(p(3, 3).parts[0].pts, 400); assert.equal(p(5, 5).parts[0].pts, 400); assert.equal(p(6, 3).parts[0].pts, 400, 'más días que la meta no dan más'); assert.equal(p(2, 4).parts[0].pts, 200); assert.equal(p(2, 1).parts[0].pts, 267, 'una meta de 1 no regala la semana'); assert.equal(pointsOf(weekRaw(ix([]), NOW), 4, []).total, 0);
  const two = ix([W('a', 0), W('b', 0)]); assert.equal(weekRaw(two, NOW).days, 1, 'dos entrenos el mismo día cuentan uno');
  const tiny = ix([W('a', 0, { items: [{ ex: 'bench', sets: [{ kind: 'normal', kg: 20, reps: 5 }] }] })]); assert.equal(weekRaw(tiny, NOW).days, 0, 'abrir y cerrar no suma');
  const full = ix([W('a', 0, { rests: rest(12, 0, 12) }, 50), W('b', 1, { rests: rest(6, 6) }, 60), W('c', 2, {}, 70), W('d', 3, {}, 80)]), r = weekRaw(full, NOW), q = pointsOf(r, 4, missionsOf(full, ex, 4, NOW)); assert.equal(q.parts.find(x => x.id === 'foco')!.pts, Math.round((250 * 18) / 24)); assert.equal(q.parts.find(x => x.id === 'retos')!.pts, 80); assert.equal(q.parts.find(x => x.id === 'marcas')!.pts, 120); assert.ok(q.total <= 1000); assert.equal(q.parts.reduce((a, x) => a + x.max, 0), 1000);
});
test('misiones: tres por semana, distintas, y no cambian a mitad de camino', () => {
  for (let k = 0; k < 40; k++) {
    const t = addDays(NOW, k * 7), past = Array.from({ length: 6 }, (_, i) => W('p' + i, k * 7 - 3 - i * 4, { rests: rest(8, 2, i % 2) })), a = missionsOf(ix(past), ex, 4, startOfWeek(t) + 36e5), b = missionsOf(ix([...past, W('n', k * 7, { rests: rest(9) }), W('m', k * 7 + 1, {})]), ex, 4, t);
    assert.equal(a.length, 3); assert.equal(new Set(a.map(m => m.id)).size, 3); assert.deepEqual(a.map(m => [m.id, m.text, m.goal]), b.map(m => [m.id, m.text, m.goal])); for (const m of [...a, ...b]) { assert.ok(m.goal >= 1 && m.now >= 0 && m.now <= m.goal && m.done === (m.now >= m.goal), m.id); assert.ok(m.text.length < 62, m.text); } assert.ok(a.every(m => !m.done), 'la semana parte de cero');
  }
  assert.equal(missionsOf(ix([]), ex, 3, NOW).length, 3, 'sin historial también hay misiones');
});
test('premios: salen de los entrenos, se eligen entre tres y no se pueden repetir ni volver a sortear', () => {
  const none = newPersona(ix([]), NOW); assert.equal(none.gift, 1); const old = Array.from({ length: 6 }, (_, i) => W('o' + i, -30 + i)), p = newPersona(ix(old), NOW); assert.equal(p.gift, 3); assert.equal(earned(ix(old), ex, 3, p, NOW), 3, 'lo de antes solo da el regalo');
  const now = [...old, W('a', 0), W('b', 1)]; assert.equal(earned(ix(now), ex, 3, p, NOW), 5); assert.equal(earned(ix([...now, W('c', 2)]), ex, 3, p, NOW), 7, 'tercer día: el día y la semana cumplida'); assert.equal(earned(ix([...now, W('c', 2), W('d', 3), W('e', 4)]), ex, 3, p, NOW), 7, 'pasarse de la meta no da más');
  let own: string[] = []; for (let i = 0; i < LOCKED.length; i++) { const o = offer(own, 7); assert.deepEqual(o, offer(own, 7)); assert.equal(o.length, Math.min(3, LOCKED.length - own.length)); assert.equal(new Set(o).size, o.length); assert.ok(o.every(k => !own.includes(k))); own = [...own, o[i % o.length]]; } assert.equal(own.length, LOCKED.length); assert.deepEqual(offer(own, 7), []); assert.equal(pendingOf(999, { ...p, own }), 0); assert.equal(pendingOf(2, { ...p, own: own.slice(0, 5) }), 0, 'borrar entrenos no quita piezas');
});
test('skins: el generador usa solo lo que tienes y cada tema se deja ver', () => {
  const r = seeded('x'), seen = new Set<string>(), names = new Set<string>(); for (let i = 0; i < 600; i++) { const k = generate([], r); seen.add(k.theme); names.add(k.name); for (const s of SLOTS) assert.ok(has([], s, k[s]), `${s} ${k[s]}`); assert.ok(k.c.every(c => COLORS[c])); assert.ok(k.name.length > 4 && k.name.length < 40, k.name); } assert.equal(seen.size, THEMES.length); assert.ok(names.size > 200);
  const all = LOCKED.map(l => l.key), kinds = new Set<string>(); for (let i = 0; i < 2500; i++) { const k = generate(all, r); for (const s of SLOTS) kinds.add(s + '.' + k[s]); } const never = LOCKED.filter(l => !kinds.has(l.key)).map(l => l.key); assert.deepEqual(never, [], 'toda pieza ganada aparece en el generador');
  const keep = generate(all, r, { head: 'corona', c: [1, 2, 3] }); assert.equal(keep.head, 'corona'); assert.deepEqual(keep.c, [1, 2, 3]);
  for (const t of THEMES) for (const [s, l] of [['pat', t.pat], ['head', t.head], ['back', t.back], ['trail', t.trail], ['body', t.body], ['shoe', t.shoe], ['top', t.top], ['low', t.low]] as const) for (const id of l || []) assert.ok(PIECES[s].some(p => p.id === id), `${t.id}: ${s} ${id}`);
});
test('skins: el código va y vuelve, y uno mal escrito no pasa', () => {
  const r = seeded('y'), all = LOCKED.map(l => l.key); for (let i = 0; i < 400; i++) { const k = generate(all, r), c = encode(k); assert.match(c, /^LW-[0-9A-Z]{5}-[0-9A-Z]{6}$/); const q = decode(c.toLowerCase().replace(/-/g, ' '))!; assert.ok(sameSkin(k, q)); assert.ok(q.name.length > 3); assert.equal(q.name, decode(c)!.name); const at = 3 + (i % 5), swap = c.slice(0, at) + c[at + 1] + c[at] + c.slice(at + 2), bad = c.slice(0, at) + (c[at] === '0' ? 'Z' : '0') + c.slice(at + 1); assert.equal(decode(bad), null); if (at < 7 && c[at] !== c[at + 1]) assert.equal(decode(swap), null); } assert.equal(decode('hola'), null); assert.equal(decode(''), null); for (const k of [undefined, CLASSIC, { ...CLASSIC, body: 'nada de eso' } as Skin]) assert.ok(lookOf(k).body.base);
});
test('ranking: la semana viaja en un enlace, sin datos privados, y no se deja alterar', () => {
  const I = ix([W('a', 0, { rests: rest(9, 1, 3) }), W('b', 1)]), me: League = { id: 'yo123456', name: 'Cata Ñuñoa', friends: [] }, card = cardOf(I, ex, 4, { corre: 4820 }, generate([], seeded('z')), NOW), code = packCard(me, card), url = `Mi semana en LightW: súmame.\nhttps://ejemplo.cl/lightw/?liga=${code}`, got = readCard(url)!; assert.equal(got.id, me.id); assert.equal(got.name, me.name); assert.deepEqual(got.card, card); assert.deepEqual(readCard(code)!.card, card); assert.ok(code.length < 230, String(code.length)); assert.ok(!/bench|60/.test(atob(code.slice(0, -4).replace(/-/g, '+').replace(/_/g, '/')).split('~').slice(2, 3).join()));
  assert.equal(readCard(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')), null); assert.equal(readCard(code.slice(0, 20) + 'A' + code.slice(21)) === null || code[20] === 'A', true); assert.equal(readCard('hola'), null);
  let l: League = { id: 'otra9999', name: 'Yo', friends: [] }; l = putCard(l, got, 5); l = putCard(l, { ...got, card: { ...card, pts: card.pts - 50 } }, 6); assert.equal(l.friends.length, 1); assert.equal(l.friends[0].cards[card.week].pts, card.pts, 'en la semana solo se sube'); assert.equal(putCard(me, got).friends.length, 0, 'uno no se agrega a sí mismo'); for (let k = 1; k < 14; k++) l = putCard(l, { ...got, card: { ...card, week: dayKey(addDays(MON, k * 7)) } }); assert.equal(Object.keys(l.friends[0].cards).length, 8);
});
test('personaje y ranking pasan por la limpieza, el respaldo y la unión', () => {
  const p = { ...newPersona(ix([]), NOW), own: ['head.corona', 'head.inventada', 'head.corona'], skin: { ...CLASSIC, head: 'nada', c: [99, 2, 3] } }, c = cleanPersona(JSON.parse(JSON.stringify(p)))!; assert.deepEqual(c.own, ['head.corona']); assert.equal(c.skin.c[0], CLASSIC.c[0]); assert.equal(cleanPersona('x'), undefined); assert.equal(cleanProfile({}).me, undefined); assert.equal(cleanProfile({ league: { id: '../x' } }).league, undefined);
  const a = joinPersona({ ...c, own: ['head.corona'], since: 10 }, { ...c, own: ['back.capa'], since: 5, closet: [cleanSkin(generate([], seeded(1)))!] })!; assert.deepEqual(a.own, ['head.corona', 'back.capa']); assert.equal(a.since, 5); assert.equal(a.closet.length, 1);
  const d = emptyData(); d.profile.me = a; d.profile.league = { id: 'yo123456', name: 'Yo', friends: [] }; d.workouts = { a: W('a', 0, { pre: 'fA', post: 'fB' }) }; const back = readBackup(makeBackup(d)).data; assert.deepEqual(back.profile.me, a); assert.equal(back.workouts.a.pre, 'fA'); assert.equal(back.workouts.a.post, 'fB'); const m = merge(toData({}), back); assert.deepEqual(m.profile.me, a); assert.equal(m.profile.league!.id, 'yo123456');
});
