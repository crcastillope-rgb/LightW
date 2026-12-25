// Agua: metas, avisos y límites. Nada de esto premia tomar de más.
import test from 'node:test';
import assert from 'node:assert/strict';
import { amount, BASE, behind, calendar, cleanWater, cleanWaterPrefs, clockOf, DAY_CAP, drop, during, EXTRA, goalOf, HOUR_MAX, joinWater, KEEP, lastHour, litres, nextNudge, nudgeDue, pace, pour, SIP, sipDue, stateOf, tooFast, WATER } from '../src/core/agua';
import { merge, toData } from '../src/core/migrate';
import type { WaterLog, WaterPrefs } from '../src/core/types';
import { dayKey } from '../src/core/util';

const D = '2026-12-25', P = (o: Partial<WaterPrefs> = {}): WaterPrefs => ({ ...WATER, ...o }), at = (h: number, m = 0) => new Date(2026, 11, 25, h, m).getTime();
test('la meta: 2 litros, 1,6 si Comida sabe que eres mujer, y medio litro más el día que entrenas', () => {
  assert.equal(goalOf(P(), false), BASE); assert.equal(goalOf(P(), true), BASE + EXTRA); assert.equal(goalOf(P(), true, 1600), 2100); assert.equal(goalOf(P({ train: false }), true), 2000); assert.equal(goalOf(P({ goal: 3000 }), false, 1600), 3000, 'la que eliges manda'); assert.equal(litres(1250), '1,25'); assert.equal(litres(2000), '2'); assert.equal(amount(250), '250 ml'); assert.equal(amount(1500), '1,5 L'); assert.equal(clockOf(545), '9:05');
});
test('sumar, quitar y no pasarse de los topes', () => {
  let l: WaterLog = pour({}, D, 250, 600); l = pour(l, D, 500, 660); assert.deepEqual(l, { [D]: { ml: 750, l: [[600, 250], [660, 500]] } }); const a = l; l = drop(l, D, 0); assert.deepEqual(l[D], { ml: 500, l: [[660, 500]] }); assert.equal(a[D].ml, 750, 'no toca el registro anterior: así funciona deshacer'); assert.deepEqual(drop(l, D, 0), {}, 'un día en cero no se guarda'); assert.equal(drop(l, D, 9), l);
  assert.deepEqual(pour(a, D, -600, 700)[D], { ml: 150, l: [[600, 150]] }, 'restar se lleva lo último'); assert.deepEqual(pour(a, D, -5000, 700), {}); assert.equal(pour({}, D, 99999, 5)[D].ml, DAY_CAP); assert.equal(pour({}, D, -100, 5)[D], undefined);
  let m: WaterLog = {}; for (let i = 0; i < KEEP + 12; i++) m = pour(m, dayKey(at(12) - (KEEP + 11 - i) * 864e5), 1000, 600); const k = Object.keys(m).sort(); assert.equal(k.length, KEEP + 12, 'los totales se guardan siempre'); assert.equal(m[k[0]].l, undefined, 'el detalle por hora, solo los últimos días'); assert.equal(m[k[0]].ml, 1000); assert.ok(m[k[20]].l);
});
test('mucha agua en poco rato se avisa: más de 1,4 litros en una hora', () => {
  const l = pour(pour({}, D, 500, 600), D, 500, 630)[D]; assert.equal(lastHour(l, 640), 1000); assert.equal(tooFast(l, 640, 400), false, 'justo en el límite'); assert.equal(tooFast(l, 640, 450), true); assert.equal(lastHour(l, 661), 500, 'lo de hace más de una hora ya no cuenta'); assert.equal(tooFast(l, 700, 1000), false); assert.equal(tooFast(undefined, 700, HOUR_MAX + 1), true); assert.equal(tooFast(l, 640, -200), false);
});
test('cómo vas: parejo entre la primera y la última hora, sin apurar', () => {
  const p = P(); assert.equal(pace(2000, p, 480), 0); assert.equal(pace(2000, p, 900), 1000); assert.equal(pace(2000, p, 1400), 2000); assert.equal(stateOf(0, 2000, p, 480), 'cero'); assert.equal(stateOf(0, 2000, p, 900), 'atras'); assert.equal(stateOf(800, 2000, p, 900), 'bien'); assert.equal(stateOf(2000, 2000, p, 900), 'lista'); assert.equal(stateOf(3500, 2000, p, 900), 'mucha'); assert.equal(behind(500, 2000, p, 900), 2); assert.equal(behind(1500, 2000, p, 900), 0);
});
test('los avisos del día: en su horario, espaciados, y se callan al cumplir la meta', () => {
  const p = P(), l = (ml: number, m: number) => pour({}, D, ml, m)[D]; assert.equal(nextNudge(undefined, 2000, p), 540); assert.equal(nudgeDue(undefined, 2000, p, 539, null), false); assert.equal(nudgeDue(undefined, 2000, p, 540, null), true); assert.equal(nudgeDue(undefined, 2000, p, 600, 540), false, 'ya avisó hace una hora'); assert.equal(nudgeDue(undefined, 2000, p, 660, 540), true);
  assert.equal(nextNudge(l(250, 600), 2000, p), 720, 'cuenta desde lo último que tomó'); assert.equal(nextNudge(l(2000, 600), 2000, p), null, 'meta cumplida'); assert.equal(nextNudge(l(250, 1200), 2000, p), null, 'después de las 21 ya no'); assert.equal(nextNudge(undefined, 2000, P({ every: 0 })), null); assert.equal(nextNudge(undefined, 2000, P({ on: false })), null);
  const much = pour(pour({}, D, 500, 700), D, 500, 701)[D]; assert.equal(nudgeDue(much, 3000, P({ every: 20 }), 730, null), false, 'si recién tomó mucho, no se le pide más');
});
test('entre series: cada 15 minutos, contando desde que partió o desde el último sorbo', () => {
  const q = (min: number, l: WaterLog = {}, o: Partial<WaterPrefs> = {}, goal = 2500) => sipDue({ d: l[D], goal, p: P(o), start: at(18), now: at(18, min) }); assert.equal(q(14), false); assert.equal(q(15), true); const l = pour({}, D, SIP, 18 * 60 + 16); assert.equal(q(30, l), false); assert.equal(q(31, l), true); assert.equal(q(20, pour({}, D, 250, 17 * 60 + 50)), true, 'lo de antes de entrenar no cuenta como sorbo del entreno');
  assert.equal(q(40, {}, { gym: 0 }), false); assert.equal(q(40, {}, { on: false }), false); assert.equal(q(40, pour({}, D, 3000, 600)), false, 'si ya tomó de sobra, no insiste'); assert.equal(q(25, {}, { gym: 30 }), false);
  assert.equal(sipDue({ d: undefined, goal: 2500, p: P(), start: at(23, 50), now: at(23, 50) + 16 * 6e4 }), true, 'un entreno que cruza la medianoche'); assert.equal(during(pour(pour({}, D, 150, 18 * 60 + 20), D, 500, 20 * 60), at(18), at(19), dayKey), 150);
});
test('el calendario: una alarma diaria por hora, en el formato que leen los teléfonos', () => {
  const t = calendar(P({ every: 180, from: 540, to: 1260 }), at(12)); assert.ok(t.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && t.endsWith('END:VCALENDAR\r\n')); assert.equal(t.match(/BEGIN:VEVENT/g)!.length, 5); assert.equal(t.match(/RRULE:FREQ=DAILY/g)!.length, 5); assert.equal(t.match(/TRIGGER:PT0M/g)!.length, 5); assert.match(t, /DTSTART:20261225T090000\r\nDTEND:20261225T090500/); assert.equal(new Set(t.match(/UID:.*/g)).size, 5); assert.ok(t.split('\r\n').every(l => l.length <= 75), 'ninguna línea pasa de 75'); assert.ok(!/T(2[4-9]|[3-9]\d)/.test(t));
  assert.equal(calendar(P({ every: 60, from: 0, to: 1410 }), at(12)).match(/BEGIN:VEVENT/g)!.length, 24);
});
test('lo guardado se limpia al abrir, y un respaldo se une sin sumar dos veces', () => {
  assert.deepEqual(cleanWater({ [D]: { ml: 500, l: [[700, 250], [600, 250]] }, '2026-12-24': { ml: 800, l: [[600, 100]] }, x: { ml: 5 }, '2026-12-23': { ml: -4 }, '2026-12-22': { ml: 'a' }, '2026-12-21': null, '2026-12-20': { ml: 300, l: 'x' } }), { [D]: { ml: 500, l: [[600, 250], [700, 250]] }, '2026-12-24': { ml: 800 }, '2026-12-20': { ml: 300 } }); assert.deepEqual(cleanWater([1]), {}); assert.deepEqual(cleanWater(null), {});
  assert.equal(cleanWaterPrefs(undefined), undefined); assert.deepEqual(cleanWaterPrefs({ goal: 99999, cup: 5, every: -1, from: 700, to: 710, gym: 'x' }), { ...WATER, from: 700, to: 1420 }); assert.equal(cleanWaterPrefs({ on: false, goal: 3000 })!.goal, 3000);
  const raw = (water: any, prefs?: any) => toData({ routines: {}, customs: {}, workouts: {}, body: [], profile: { water: prefs }, water }), a = raw({ [D]: { ml: 750, l: [[600, 250], [660, 500]] } }, { cup: 300 }), b = raw({ [D]: { ml: 250, l: [[600, 250]] }, '2026-12-24': { ml: 2000 } }), m = merge(a, b); assert.deepEqual(m.water, { [D]: a.water[D], '2026-12-24': { ml: 2000 } }); assert.deepEqual(joinWater(b.water, a.water)[D], a.water[D]); assert.equal(a.profile.water!.cup, 300);
  assert.deepEqual(toData(JSON.parse(JSON.stringify(a))).water, a.water, 'ida y vuelta por el respaldo'); assert.deepEqual(toData({ routines: {}, workouts: {} }).water, {}, 'los datos de antes de la 4.2 parten sin agua');
});
