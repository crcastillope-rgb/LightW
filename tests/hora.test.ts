// La hora de un entreno: qué se propone cuando se olvidó terminar, se abrió antes o se anotó después.
import test from 'node:test'; import assert from 'node:assert/strict';
import { endAt, isOdd, LONG, marksOf, nudge, review, startAt, whenText, whyText, type Mark } from '../src/core/hora';
import { cleanLive, cleanWorkout } from '../src/core/migrate';
import { duration, fmtTime, HOUR, MIN } from '../src/core/util';

const D = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime(), U = 70 * MIN;
/** Series cada `gap` minutos desde esa hora. */
const sets = (from: number, n: number, gap = 4): Mark[] => Array.from({ length: n }, (_, i) => ({ at: from + i * gap * MIN }));
const de = (h: { start: number; end: number }) => `${fmtTime(h.start)} a ${fmtTime(h.end)}`;

test('un entreno normal se guarda sin preguntar', () => {
  const s = D(28, 19), l = sets(D(28, 19, 6), 16); const h = review(s, l, D(28, 20, 9), U); assert.equal(isOdd(h), false); assert.equal(de(h), '19:00 a 20:09');
  assert.equal(isOdd(review(s, [...sets(D(28, 19, 6), 8), ...sets(D(28, 20, 18), 8)], D(28, 20, 50), U)), false, 'un corte de tres cuartos de hora en medio, y siguió entrenando');
  assert.equal(isOdd(review(s, [{ at: D(28, 19, 55), took: 50 * MIN }, ...sets(D(28, 20), 5)], D(28, 20, 22), U)), false, 'el cardio largo no es un hueco');
  assert.equal(isOdd(review(s, sets(D(28, 20, 10), 15, 0.05), D(28, 20, 12), U)), false, 'anotó todo al final: la hora está bien');
  assert.equal(isOdd(review(s, [], D(28, 19, 40), U)), false);
});
test('se le olvidó terminar: propone la última serie', () => {
  const s = D(28, 19), l = sets(D(28, 19, 6), 16), h = review(s, l, D(29, 13), U); assert.equal(h.why, 'tarde'); assert.equal(de(h), '19:00 a 20:07'); assert.equal(whyText(h, s, D(29, 13), U), 'Tu última serie fue ayer a las 20:06.');
  assert.equal(review(s, l, D(28, 20, 40), U).why, 'tarde', 'media hora después, el mismo día');
});
test('al otro día marca lo que le faltaba: no se guardan 18 horas', () => {
  const s = D(28, 19), l = [...sets(D(28, 19, 6), 16), { at: D(29, 13) }, { at: D(29, 13) + 4000 }], h = review(s, l, D(29, 13, 1), U); assert.equal(h.why, 'salto'); assert.equal(de(h), '19:00 a 20:07'); assert.equal(h.last, D(28, 20, 6)); assert.equal(whyText(h, s, D(29, 13, 1), U), 'Marcaste 2 series 16 h 54 min después que las demás. Parece que terminaste ayer a las 20:06.');
  assert.equal(de(review(s, [...sets(D(28, 19, 6), 16), ...sets(D(29, 13), 5)], D(29, 13, 20), U)), '19:00 a 20:07', 'aunque las marque de a poco');
  assert.equal(review(s, [...sets(D(28, 19, 6), 16), { at: D(28, 21, 15) }], D(28, 21, 16), U).why, 'salto', 'también si fue una hora después');
  assert.equal(isOdd(review(s, [...sets(D(28, 19, 6), 10), { at: D(28, 20, 40) }], D(28, 20, 41), U, D(28, 20, 38))), false, 'si dijo que seguía entrenando, esa serie cuenta');
});
test('anotó todo al otro día: se propone lo que suele demorar', () => {
  const s = D(28, 19), now = D(29, 13), h = review(s, sets(now - 2 * MIN, 15, 0.1), now, U); assert.equal(h.why, 'largo'); assert.equal(h.end - h.start, U); assert.equal(whyText(h, s, now, U), 'Quedaría en 18 h, y sueles demorar 1 h 10 min.'); assert.equal(whyText(h, s, now), 'Quedaría en 18 h, que es mucho para un entreno.');
  assert.equal(review(s, [{ at: D(28, 19, 5) }, ...sets(now - 2 * MIN, 14, 0.1)], now, U).end, s + U, 'una sola serie a tiempo no dice cuándo terminó'); assert.equal(review(s, [], now, U).why, 'largo');
});
test('lo abrió mucho antes de empezar: propone desde la primera serie', () => {
  const s = D(28, 8, 10), l = sets(D(28, 19, 5), 16), h = review(s, l, D(28, 20, 8), U); assert.equal(h.first, D(28, 19, 5)); assert.equal(de(h), '19:00 a 20:08'); assert.equal(whyText(h, s, D(28, 20, 8), U), 'Lo abriste a las 08:10, pero la primera serie fue a las 19:05.');
  assert.equal(de(review(s, [{ at: D(28, 8, 12) }, ...l], D(28, 20, 8), U)), '19:00 a 20:08', 'aunque haya marcado una sin querer'); assert.equal(isOdd(review(D(28, 18, 40), l, D(28, 20, 8), U)), false, '25 minutos de calentamiento es normal');
  const x = review(s, l, D(29, 9), U); assert.equal(de(x), '19:00 a 20:06'); assert.equal(whyText(x, s, D(29, 9), U), 'Tu última serie fue ayer a las 20:05. Lo abriste ayer a las 08:10, pero la primera serie fue a las 19:05.');
});
test('más de tres horas de corrido: pregunta, sin cambiar nada', () => { const s = D(28, 17), h = review(s, sets(D(28, 17, 5), 50), D(28, 20, 23), U); assert.equal(h.why, 'largo'); assert.equal(de(h), '17:00 a 20:23'); assert.match(whyText(h, s, D(28, 20, 23), U), /Llevas 3 h 23 min/); assert.ok(LONG > 2.5 * HOUR); });
test('pase lo que pase, el término va después del inicio y no en el futuro', () => {
  let a = 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 4000; k++) { const s = D(28, 6) + r() * 12 * HOUR, now = s + r() ** 3 * 60 * HOUR, l = Array.from({ length: Math.floor(r() * 20) }, () => ({ at: s + r() * (now - s), took: r() < 0.2 ? r() * HOUR : 0 })).sort((x, y) => x.at - y.at), h = review(s, l, now, 20 * MIN + r() * 2 * HOUR, r() < 0.2 ? s + r() * (now - s) : 0); assert.ok(h.start >= s && h.end > h.start && h.end <= Math.max(now, s + MIN) + MIN + 1, JSON.stringify({ s, now, h })); if (!isOdd(h)) assert.ok(h.end - h.start <= LONG + 1 && h.start === s, 'si no pregunta, es porque calza'); }
});
test('la hora a mano: cae en el día que corresponde', () => {
  assert.equal(endAt(D(28, 19), '20:30'), D(28, 20, 30)); assert.equal(endAt(D(28, 23, 10), '00:20'), D(29, 0, 20)); assert.equal(startAt(D(28, 19), D(28, 20), '18:30'), D(28, 18, 30)); assert.equal(startAt(D(28, 23, 50), D(29, 1), '00:10'), D(29, 0, 10)); assert.equal(startAt(D(29, 0, 10), D(29, 1), '23:50'), D(28, 23, 50));
  assert.equal(fmtTime(nudge(D(28, 20, 11), 1)), '20:15'); assert.equal(fmtTime(nudge(D(28, 20, 11), -1)), '20:10'); assert.equal(fmtTime(nudge(D(28, 20, 10), -1)), '20:05'); assert.equal(fmtTime(nudge(D(28, 20, 15), 1)), '20:20');
});
test('cómo se dice cuándo fue', () => { const n = D(29, 13); assert.equal(whenText(D(29, 9), n), 'a las 09:00'); assert.equal(whenText(D(28, 20, 10), n), 'ayer a las 20:10'); assert.equal(whenText(D(26, 20, 10), n), 'el sábado a las 20:10'); assert.equal(whenText(D(8, 20, 10), n), 'el 8 de diciembre a las 20:10'); assert.equal(duration(U), '1 h 10 min'); });
test('los datos nuevos pasan la limpieza, y los de antes siguen igual', () => {
  const l = cleanLive({ id: 'a', name: 'x', start: D(28, 19), still: D(28, 21), items: [{ ex: 'squat', sets: [{ kind: 'normal', kg: 80, reps: 8, ok: true, at: D(28, 19, 5) }, { kind: 'normal', kg: 80, reps: 8 }] }, { ex: 'run', sets: [{ kind: 'normal', mins: 20, ok: true, at: D(28, 19, 40) }] }] })!; assert.equal(l.still, D(28, 21)); assert.deepEqual(marksOf(l.items), [{ at: D(28, 19, 5), took: 0 }, { at: D(28, 19, 40), took: 20 * MIN }]);
  const w = { id: 'b', name: 'x', start: D(28, 19), end: D(28, 20), items: [{ ex: 'squat', sets: [{ kind: 'normal', kg: 80, reps: 8 }] }] }; assert.equal(cleanWorkout({ ...w, sure: true })!.sure, true); assert.equal('sure' in cleanWorkout(w)!, false);
});
