// Los dedos en los juegos: qué se entiende de cada gesto.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Swipes } from '../src/games/dedos';
const make = () => { const out: string[] = []; return { out, S: new Swipes(d => out.push(d), () => out.push('t')) }; };
/** Mueve un dedo por estos puntos: [x, y, milisegundos desde el anterior]. */
const line = (S: Swipes, id: number, t0: number, P: [number, number, number][], o: { up?: boolean } = {}) => { let t = t0; P.forEach(([x, y, d], i) => { t += d; if (!i) S.down(id, x, y, t); else S.move(id, x, y, t); }); const l = P[P.length - 1]; if (o.up !== false) S.up(id, l[0], l[1], t + 8); return t; };
const seg = (x: number, y: number, dx: number, dy: number, ms: number, n = 8): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => [x + (dx * i) / n, y + (dy * i) / n, i ? ms / n : 0]);

test('un deslizamiento es una jugada, sea corto o cruce la pantalla', () => {
  for (const [dx, dy, d] of [[-30, 0, 'l'], [-110, 6, 'l'], [-300, 30, 'l'], [260, -40, 'r'], [4, -180, 'u'], [-10, 220, 'd']] as [number, number, string][]) for (const ms of [40, 90, 160, 260]) for (const n of [2, 5, 14]) { const { out, S } = make(); line(S, 1, 0, seg(200, 400, dx, dy, ms, n)); assert.deepEqual(out, [d], `${dx},${dy} en ${ms} ms con ${n} puntos`); }
});
test('sin soltar el dedo se puede doblar, volver o repetir después de una pausa', () => {
  { const { out, S } = make(); line(S, 1, 0, [...seg(200, 400, -90, 0, 90), ...seg(110, 400, 90, 0, 90).slice(1)]); assert.deepEqual(out, ['l', 'r'], 'ir y volver'); }
  { const { out, S } = make(); line(S, 1, 0, [...seg(200, 400, -90, 0, 90), ...seg(110, 400, 0, -90, 90).slice(1)]); assert.deepEqual(out, ['l', 'u'], 'al lado y arriba'); }
  { const { out, S } = make(); const a = seg(200, 400, -70, 0, 80), b = seg(130, 400, -70, 0, 80).slice(1); b[0][2] += 160; line(S, 1, 0, [...a, ...b]); assert.deepEqual(out, ['l', 'l'], 'dos veces, con una pausa entre medio'); }
  { const { out, S } = make(); line(S, 1, 0, seg(200, 400, 150, 90, 120, 12)); assert.deepEqual(out, ['r'], 'en diagonal vale uno'); }
});
test('arrastrar el dedo despacio cuenta una sola vez', () => {
  const { out, S } = make(); line(S, 1, 0, seg(300, 400, -200, 0, 2400, 150)); assert.deepEqual(out, ['l']);
});
test('tocar, temblar y arrepentirse', () => {
  { const { out, S } = make(); line(S, 1, 0, seg(200, 400, 6, -5, 90, 3)); assert.deepEqual(out, ['t'], 'un toque con el dedo algo movido'); }
  { const { out, S } = make(); line(S, 1, 0, seg(200, 400, 3, 2, 700, 3)); assert.deepEqual(out, [], 'dejar el dedo apoyado no es tocar'); }
  { const { out, S } = make(); line(S, 1, 0, seg(200, 400, -90, 0, 90), { up: false }); S.up(1, 118, 402, 120); assert.deepEqual(out, ['l'], 'al soltar el dedo se devuelve un poco'); }
  { const { out, S } = make(); line(S, 1, 0, seg(200, 400, -12, 0, 60), { up: false }); S.cancel(1); S.move(1, 100, 400, 90); assert.deepEqual(out, [], 'si el teléfono corta el gesto, no pasa nada'); }
  { const { out, S } = make(); S.down(1, 200, 400, 0); S.up(1, 150, 400, 60); assert.deepEqual(out, ['l'], 'tan rápido que solo se vio bajar y soltar'); }
});
test('dos pulgares no se estorban', () => {
  { const { out, S } = make(); S.down(1, 80, 600, 0); S.down(2, 300, 600, 60); S.up(1, 82, 601, 500); S.move(2, 280, 600, 510); S.move(2, 250, 600, 520); S.up(2, 240, 600, 530); assert.deepEqual(out, ['l'], 'levantar uno no corta el gesto del otro'); }
  { const { out, S } = make(); S.down(1, 80, 600, 0); S.down(2, 300, 600, 5); for (let i = 1; i < 7; i++) { S.move(1, 80, 600 - i * 12, 5 + i * 14); S.move(2, 300 - i * 12, 600, 9 + i * 14); } S.up(1, 80, 520, 120); S.up(2, 220, 600, 126); assert.deepEqual([...out].sort(), ['l', 'u'], 'cada uno hace lo suyo'); }
});
