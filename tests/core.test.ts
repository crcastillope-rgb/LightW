// Pruebas de los cálculos. Corren con: npm run unit
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advise, barOf, insights, parseRange, platesFor, stepOf, warmup } from '../src/core/coach';
import { ALIAS, BY_ID, increment, LIBRARY, resolve, search, similar, twinOf, usesBar } from '../src/core/exercises';
import { goalText } from '../src/core/goals';
import { gradeOf } from '../src/core/grade';
import { fixText, importRows, parseCSV, parseDate } from '../src/core/importers';
import { joinInto } from '../src/core/join';
import { spoken } from '../src/ruta/voz';
import { cleanLive, cleanProfile, cleanRoutine, cleanSet, cleanWorkout, counts, makeBackup, merge, readBackup, toCSV, toData } from '../src/core/migrate';
import { PROGRAMS, programRoutines } from '../src/core/programs';
import { buildIndex, e1rm, lastSets, muscleSets, sameSet, streak, volumeOf, weeks } from '../src/core/stats';
import { emptyData, type SetData, type Workout } from '../src/core/types';
import { barIn, fit, fromUnit, LB_PLATES, plateKg, toUnit, withUnit } from '../src/core/units';
import { addDays, ago, clock, dayKey, duration, joinY, norm, startOfWeek, weekday } from '../src/core/util';

const r = (id: string) => resolve(id, {}), T0 = new Date(2026, 5, 1, 19).getTime();
const S = (kg: number, reps: number, kind: SetData['kind'] = 'normal'): SetData => ({ kind, kg, reps });
const W = (id: string, day: number, items: [string, SetData[]][]): Workout => ({ id, name: 'Prueba', start: addDays(T0, day), end: addDays(T0, day) + 36e5, items: items.map(([ex, sets]) => ({ ex, sets })) });
const ix = (ws: Workout[], bw = 80) => buildIndex(Object.fromEntries(ws.map(w => [w.id, w])), r, bw);

test('fechas: la semana parte el lunes y aguanta el cambio de hora', () => {
  assert.equal(weekday(new Date(2026, 11, 21).getTime()), 1); assert.equal(dayKey(startOfWeek(new Date(2026, 11, 20, 23, 59).getTime())), '2026-12-14');
  for (const d of [new Date(2026, 8, 6, 12), new Date(2026, 3, 5, 12)]) { const s = startOfWeek(d.getTime()); assert.equal(weekday(s), 1); assert.equal(new Date(addDays(s, 7)).getHours(), 0); }
  assert.equal(ago(addDays(T0, -1), T0), 'ayer'); assert.equal(clock(65000), '1:05'); assert.equal(clock(3725000), '1:02:05'); assert.equal(duration(65 * 6e4), '1 h 05 min'); assert.equal(joinY(['pecho', 'hombro', 'isquios']), 'pecho, hombro e isquios');
});
test('1RM y récords', () => {
  assert.equal(e1rm(100, 1), 100); assert.equal(Math.round(e1rm(100, 10)), 133); assert.equal(e1rm(0, 10), 0);
  const i = ix([W('a', 0, [['bench', [S(60, 12, 'warmup'), S(80, 8)]]]), W('b', 7, [['bench', [S(80, 9)]]]), W('c', 14, [['bench', [S(85, 5)]]]), W('d', 21, [['bench', [S(80, 9)]]])]);
  assert.equal(i.prs.has('a'), false, 'la primera vez no es récord'); assert.equal(i.prs.get('b')![0].kind, '1rm'); assert.equal(i.prs.get('c')![0].kind, 'kg'); assert.equal(i.prs.has('d'), false); assert.equal(i.best.get('bench')!.kg, 85); assert.equal(i.byEx.get('bench')![0].w.id, 'd');
});
test('el calentamiento no cuenta ni en volumen ni en series', () => { const w = W('a', 0, [['bench', [S(60, 10, 'warmup'), S(80, 10)]]]); assert.equal(volumeOf(w, r), 800); assert.equal(muscleSets([w], r).zone.pecho, 1); assert.equal(muscleSets([w], r).zone.triceps, 0.5); });
test('serie anterior: los calentamientos se emparejan entre sí', () => { const p = [S(40, 10, 'warmup'), S(60, 8), S(70, 6)], n = [S(0, 0, 'warmup'), S(0, 0, 'warmup'), S(0, 0), S(0, 0)]; assert.equal(sameSet(p, n, 0)!.kg, 40); assert.equal(sameSet(p, n, 1), null); assert.equal(sameSet(p, n, 2)!.kg, 60); assert.equal(sameSet(p, n, 3)!.kg, 70); });

test('entrenador: suma repeticiones y después sube el peso', () => {
  const plan = [S(80, 8), S(80, 8), S(80, 8)], one = ix([W('a', 0, [['bench', [S(80, 8), S(80, 8), S(80, 7)]]])]).byEx.get('bench')!, a = advise(BY_ID.get('bench')!, one, plan, '6–8', undefined, addDays(T0, 7));
  assert.equal(a.move, 'rep'); assert.deepEqual(a.sets.map(s => s!.reps), [8, 8, 8]); assert.ok(a.sets.every(s => s!.kg === 80));
  const full = ix([W('a', 0, [['bench', [S(80, 8), S(80, 8), S(80, 8)]]])]).byEx.get('bench')!, b = advise(BY_ID.get('bench')!, full, plan, '6–8', undefined, addDays(T0, 7)); assert.equal(b.move, 'up'); assert.equal(b.sets[0]!.kg, 82.5); assert.ok(b.sets[0]!.reps! >= 6 && b.sets[0]!.reps! <= 8);
});
test('entrenador: en pirámide solo empuja la serie pesada', () => {
  const h = ix([W('a', 0, [['incline_bar', [S(60, 12, 'warmup'), S(70, 10), S(80, 8), S(90, 5)]]])]).byEx.get('incline_bar')!, a = advise(BY_ID.get('incline_bar')!, h, [S(60, 12, 'warmup'), S(70, 10), S(80, 8), S(90, 5)], undefined, undefined, addDays(T0, 5));
  assert.deepEqual(a.sets.map(s => [s!.kg, s!.reps]), [[60, 12], [70, 10], [80, 8], [90, 6]]); assert.equal(a.sets[1]!.move, 'same'); assert.equal(a.sets[3]!.move, 'rep');
});
test('entrenador: vuelve suave tras una pausa, descarga si vienes bajando y avisa la primera vez', () => {
  const h = ix([W('a', 0, [['squat', [S(120, 6)]]])]).byEx.get('squat')!; assert.equal(advise(BY_ID.get('squat')!, h, [S(120, 6)], undefined, undefined, addDays(T0, 40)).move, 'back');
  const d = ix([W('a', 0, [['squat', [S(120, 8)]]]), W('b', 5, [['squat', [S(120, 8)]]]), W('c', 10, [['squat', [S(120, 6)]]]), W('d', 15, [['squat', [S(115, 5)]]])]).byEx.get('squat')!; assert.equal(advise(BY_ID.get('squat')!, d, [S(120, 6)], undefined, undefined, addDays(T0, 19)).move, 'back');
  assert.equal(advise(BY_ID.get('squat')!, [], [S(0, 8)]).move, 'new');
});
test('rangos, salto de peso, discos y calentamiento', () => {
  assert.deepEqual(parseRange('8–12'), [8, 12]); assert.deepEqual(parseRange('10 por pierna'), [10, 10]); assert.equal(parseRange(''), null); assert.equal(stepOf(BY_ID.get('bench')!, []), 2.5); assert.equal(stepOf(BY_ID.get('bench')!, [], { step: 1 }), 1);
  assert.deepEqual(platesFor(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]).side, [25, 15]); assert.deepEqual(platesFor(82.5, 20, [20, 10, 5, 2.5, 1.25]).side, [20, 10, 1.25]); assert.equal(platesFor(83, 20, [20, 10, 5, 2.5, 1.25]).rest, 0.5); assert.equal(platesFor(15, 20, [10]).rest, -5);
  const w = warmup(100, 20); assert.deepEqual(w.map(s => s.kg), [45, 65, 82.5]); assert.ok(w.every(s => s.kind === 'warmup')); assert.equal(barOf(BY_ID.get('skull')!, undefined, 20), 10); assert.equal(barOf(BY_ID.get('bench')!, undefined, 20), 20); assert.equal(barOf(BY_ID.get('legpress')!, undefined, 20), 0);
});

const V1 = { rt: { r1: { id: 'r1', name: 'Pierna', f: 'Mi semana', days: [4, 1], o: 2, items: [{ ex: 'squat', rest: 150, rr: '6–8', sets: [{ t: 'w', kg: 60, r: 10 }, { t: 'n', kg: 100, r: 8 }] }] } }, ex: { c1: { id: 'c1', n: 'Remo Hammer', g: 'espalda', ty: 'w', q: 'Máquina', m: ['espalda'], base: 'iso_row', note: '' } },
  wo: { w1: { id: 'w1', name: 'Pierna', rid: 'r1', start: T0, end: T0 + 5e6, ls: T0 + 49e5, note: '', cp: 0.9, items: [{ ex: 'squat', note: 'bien', sets: [{ t: 'w', kg: 60, r: 10 }, { t: 'f', kg: 100, r: 8, pr: 1 }] }, { ex: 'plank', note: '', sets: [{ t: 'n', s: 60 }] }] } }, prof: { rest: 120, goal: 4, sound: 0, nt: 1, bk: 123 }, body: { e: [{ d: '2026-06-01', kg: 80.5 }] }, act: { id: 'a1', name: 'Pecho', start: T0, la: T0 + 1e6, re: 0, items: [{ ex: 'bench', rest: null, rr: '', note: '', sets: [{ t: 'n', tk: 80, tr: 8, kg: 80, r: 8, d: true }, { t: 'n', tk: 80, tr: 8, kg: null, r: null, d: false }] }] } };
test('los datos de la versión 1 pasan completos a la 2', () => {
  const d = toData(V1); assert.deepEqual(counts(d), { routines: 1, workouts: 1, customs: 1, body: 1 }); const w = d.workouts.w1; assert.equal(w.rid, 'r1'); assert.equal(w.last, T0 + 49e5); assert.equal(w.done, 0.9); assert.deepEqual(w.items[0].sets, [{ kind: 'warmup', kg: 60, reps: 10 }, { kind: 'failure', kg: 100, reps: 8 }]); assert.deepEqual(w.items[1].sets, [{ kind: 'normal', secs: 60 }]);
  assert.deepEqual(d.routines.r1.days, [1, 4]); assert.equal(d.routines.r1.items[0].range, '6–8'); assert.equal(d.customs.c1.like, 'iso_row'); assert.equal(d.profile.rest, 120); assert.equal(d.profile.sound, false); assert.equal(d.profile.notify, true); assert.equal(d.live!.items[0].sets[0].ok, true); assert.deepEqual(d.live!.items[0].sets[1].plan, { kind: 'normal', kg: 80, reps: 8 }); assert.equal(d.live!.items[0].sets[1].kg, undefined);
});
test('respaldos: ida y vuelta, y lectura del formato antiguo', () => {
  const d = toData(V1), b = readBackup(makeBackup(d)); assert.deepEqual(b.data.workouts, d.workouts); assert.deepEqual(b.data.routines, d.routines); assert.equal(b.data.live, null);
  const old = readBackup(JSON.stringify({ app: 'mis-rutinas', v: 1, at: 5, ...V1 })); assert.equal(Object.keys(old.data.workouts).length, 1); assert.throws(() => readBackup('{"app":"otra"}')); assert.throws(() => readBackup('hola'));
  const m = merge(d, { ...emptyData(), workouts: { x: { ...d.workouts.w1, id: 'x' } } }); assert.equal(Object.keys(m.workouts).length, 2); assert.equal(m.live, d.live); assert.match(toCSV(d, id => r(id).name), /Sentadilla con barra;2;al fallo;100;8/);
});
test('datos rotos no botan la app', () => {
  for (const x of [null, undefined, 5, 'x', [], { workouts: [null, { start: 'x' }, { id: 1 }], routines: 'no', body: [{ d: 'ayer', kg: 80 }, { d: '2026-01-01', kg: 9999 }], profile: { goal: 99, plates: ['a'] } }]) { const d = toData(x); assert.equal(Object.keys(d.workouts).length, 0); assert.equal(d.body.length, 0); assert.equal(d.profile.goal, 5); assert.ok(d.profile.plates.length); }
  assert.equal(cleanWorkout({ start: 5, items: [{ ex: 'bench', sets: [{ kg: '82,5', reps: -3 }] }] })!.items[0].sets[0].kg, 82.5); assert.equal(cleanLive({ items: [] }), null); assert.equal(cleanRoutine({ days: [0, 3, 3, 9] })!.days.length, 1);
});
test('importa el archivo de ejemplo de Hevy', () => {
  const rows = parseCSV(readFileSync(new URL('./datos-ejemplo.csv', import.meta.url), 'utf8')), a = importRows(rows, emptyData()); assert.equal(a.workouts.length, 3); assert.equal(a.customs.length, 0); assert.equal(a.routines.length, 3);
  const leg = a.workouts.find(w => /Pierna/.test(w.name))!; assert.deepEqual(leg.items.map(i => i.ex), ['squat', 'legpress', 'plank']); assert.equal(leg.items[2].sets[0].secs, 60); assert.equal(a.workouts[0].items.at(-1)!.sets[0].mins, 15);
  const d = emptyData(); for (const w of a.workouts) d.workouts[w.id] = w; assert.equal(importRows(rows, d).skipped, 3, 'no duplica'); assert.throws(() => importRows([['a', 'b'], ['1', '2']], emptyData()));
  assert.equal(fixText('MÃ¡quina'), 'Máquina'); assert.equal(dayKey(parseDate('10 dic 2026, 20:24')), '2026-12-10'); assert.equal(dayKey(parseDate('2026-12-10 20:24')), '2026-12-10');
});
test('biblioteca, búsqueda, alternativas y planes', () => {
  assert.equal(LIBRARY.length, 154); for (const e of LIBRARY) { assert.ok(e.anim && e.main.length && e.steps.length, e.id); } assert.equal(search(LIBRARY, 'press banca')[0].group, 'pecho'); assert.equal(search(LIBRARY, 'sentadilla')[0].id, 'squat'); assert.ok(search(LIBRARY, 'biceps polea').some(e => e.id === 'cable_curl'));
  assert.ok(similar(BY_ID.get('bench')!, LIBRARY).some(e => e.id === 'db_bench')); assert.ok(!similar(BY_ID.get('bench')!, LIBRARY).some(e => e.id === 'squat')); for (const p of PROGRAMS) { assert.equal(p.plan.flatMap(x => x.days).length, p.days); for (const x of programRoutines(p, 0, id => r(id).metric)) for (const i of x.items) assert.ok(BY_ID.has(i.ex), i.ex); }
});
test('cada nombre lleva a un solo ejercicio', () => {
  const M = new Map<string, string>(); for (const e of LIBRARY) for (const a of new Set([e.name, ...e.alias].map(norm))) { assert.ok(!M.has(a) || M.get(a) === e.id, `«${a}» está en ${M.get(a)} y en ${e.id}`); M.set(a, e.id); }
});
test('los ejercicios de la 4.1 se encuentran por su nombre y al importar', () => {
  const uno = (q: string) => search(LIBRARY, q)[0]?.id, trae = (n: string) => ALIAS.get(norm(n));
  assert.ok(search(LIBRARY, 'cuello').length >= 5); assert.equal(uno('sentadilla frontal'), 'front_squat'); assert.equal(uno('press arnold'), 'arnold'); assert.equal(uno('pesa rusa'), 'kb_swing'); assert.equal(uno('burpee'), 'burpee');
  for (const [n, id] of [['Lying Neck Curls (Weighted)', 'neck_flex'], ['Lying Neck Extension (Weighted)', 'neck_ext'], ['Front Squat', 'front_squat'], ['Goblet Squat', 'goblet'], ['Arnold Press (Dumbbell)', 'arnold'], ['Chin Up', 'chinup'], ['Sumo Deadlift', 'sumo_dl'], ['Ab Wheel', 'ab_wheel'], ['Rowing Machine', 'rower'], ['Upright Row (Barbell)', 'upright_row']]) assert.equal(trae(n), id, n);
  for (const [n, id] of [['Running', 'run_out'], ['Hiking', 'hike'], ['Trekking', 'trek'], ['Treadmill', 'run'], ['Senderismo', 'hike']]) assert.equal(trae(n), id, n);
  assert.equal(trae('Bench Press (Barbell)'), 'bench'); assert.equal(trae('Squat (Barbell)'), 'squat'); assert.equal(trae('Deadlift (Barbell)'), 'deadlift');
});
test('el cardio nuevo de Hevy entra en minutos', () => {
  const H = ['title', 'start_time', 'end_time', 'exercise_title', 'set_type', 'weight_kg', 'reps', 'distance_km', 'duration_seconds'], a = importRows([H, ['Cardio', '3 dic 2026, 19:00', '3 dic 2026, 19:40', 'Rowing Machine', 'normal', '', '', '', '600'], ['Cardio', '3 dic 2026, 19:00', '3 dic 2026, 19:40', 'Dead Hang', 'normal', '', '', '', '45']], emptyData()); assert.equal(a.customs.length, 0);
  assert.deepEqual(a.workouts[0].items.map(i => [i.ex, i.sets[0].mins, i.sets[0].secs]), [['rower', 10, undefined], ['dead_hang', undefined, 45]]);
});
test('un ejercicio propio que ahora viene en LightW se junta sin perder nada', () => {
  const c = (id: string, name: string, metric: any = 'weight', o = {}) => ({ id, name, metric, group: 'otro', muscles: [], ...o }), d = emptyData(); for (const x of [c('c1', 'Lying Neck Curls (Weighted)'), c('c2', 'Elliptical Trainer', 'time'), c('c3', 'Mi invento'), c('c4', 'Lying Neck Extension', 'weight', { apart: true }), c('c5', 'Lateral Neck Flexion', 'cardio')]) d.customs[x.id] = x;
  assert.deepEqual(Object.values(d.customs).map(x => twinOf(x)?.id), ['neck_flex', 'elliptical', undefined, undefined, undefined], 'solo si se llama igual, se anota parecido y no se pidió dejarlo aparte'); assert.ok(resolve('c1', d.customs).anim, 'mientras tanto ya se ve con su movimiento'); assert.equal(resolve('c3', d.customs).anim, null);
  d.workouts = { a: W('a', 0, [['c1', [S(5, 12), S(5, 10)]], ['c2', [{ kind: 'normal', secs: 600 }]]]), b: W('b', 1, [['squat', [S(80, 5)]]]) }; d.routines = { r: { id: 'r', name: 'Cuello', days: [1], order: 1, created: 1, updated: 1, items: [{ ex: 'c1', range: '10–12', rest: 60, sets: [S(5, 12)] }] } }; d.live = { id: 'l', name: 'Cuello', start: 1, updated: 1, items: [{ ex: 'c2', sets: [{ kind: 'normal', secs: 300, ok: true, plan: { kind: 'normal', secs: 300 } }] }] };
  d.profile = { ...d.profile, ex: { c1: { note: 'con toalla', fav: true }, neck_flex: { rest: 45 } }, goals: [{ id: 'g', ex: 'c1', kg: 10, reps: 10, created: 1 }] }; const copy = structuredClone(d), n = joinInto(d, { c1: 'neck_flex', c2: 'elliptical', zz: 'squat' });
  assert.deepEqual(d, copy, 'no toca lo que recibe'); assert.deepEqual(n.workouts.a.items.map(i => i.ex), ['neck_flex', 'elliptical']); assert.deepEqual(n.workouts.a.items[0].sets, d.workouts.a.items[0].sets); assert.equal(n.workouts.a.items[1].sets[0].mins, 10); assert.equal(n.workouts.a.items[1].sets[0].secs, undefined); assert.equal(n.workouts.b, d.workouts.b);
  assert.equal(n.routines.r.items[0].ex, 'neck_flex'); assert.equal(n.routines.r.items[0].range, '10–12'); assert.deepEqual(n.live!.items[0].sets[0], { kind: 'normal', ok: true, mins: 5, plan: { kind: 'normal', mins: 5 } }); assert.deepEqual(n.profile.ex, { neck_flex: { note: 'con toalla', fav: true, rest: 45 } }); assert.equal(n.profile.goals![0].ex, 'neck_flex'); assert.deepEqual(Object.keys(n.customs), ['c3', 'c4', 'c5']); assert.equal(joinInto(d, {}), d);
  assert.equal(buildIndex(Object.values(n.workouts), id => resolve(id, n.customs)).best.get('neck_flex')?.kg, 5, 'el historial aparece en el nuevo'); assert.equal(toData(JSON.parse(JSON.stringify(d))).customs.c4.apart, true);
});
test('el cuello parte suave: sube de a poco y no cuenta como algo que falte', () => {
  const e = BY_ID.get('neck_flex')!; assert.equal(e.group, 'cuello'); assert.equal(increment(e), 1.25); assert.ok(!usesBar(e)); for (const p of PROGRAMS) for (const x of programRoutines(p, 0, id => r(id).metric)) for (const i of x.items) assert.notEqual(BY_ID.get(i.ex)!.group, 'cuello', 'ningún plan lo trae puesto');
  const ws = Array.from({ length: 10 }, (_, k) => W('w' + k, k * 4, [['neck_flex', [S(5, 12)]], ['squat', [S(100, 8)]]])), n = insights(ix(ws), r, 3, addDays(T0, 37)); assert.ok(n.some(x => x.kind === 'stall' && x.ex === 'squat')); assert.ok(!n.some(x => x.ex === 'neck_flex'), 'no apura al cuello por mantener el peso');
  const sube = Array.from({ length: 6 }, (_, k) => W('u' + k, k * 4, [['neck_flex', [S(5 + k * 5, 12)]]])); assert.ok(stepOf(e, ix(sube).byEx.get('neck_flex')!) <= 2.5, 'aunque la persona suba de a 5, se propone menos');
});
test('nota, racha, semanas y consejos', () => {
  const ws = Array.from({ length: 10 }, (_, k) => W('w' + k, k * 4, [['bench', [S(80 + k, 8)]], ['squat', [S(100, 8)]]])), i = ix(ws), now = addDays(T0, 37); const g = gradeOf({ ...ws[9], done: 1 }, i, r); assert.ok(g.q >= 6 && g.q <= 7); assert.equal(g.prs, 1); assert.ok(gradeOf({ ...ws[9], done: 0.2 }, i, r).q < 5, 'un entreno a medias no llega a «Bueno»'); assert.ok(streak(i, now) >= 5); assert.equal(weeks(i, 6, now).length, 6);
  const n = insights(i, r, 3, now); assert.ok(n.some(x => x.kind === 'up' && x.ex === 'bench')); assert.ok(n.some(x => x.kind === 'stall' && x.ex === 'squat')); assert.equal(lastSets(i, 'bench', 'w9')!.w.id, 'w8');
});

test('libras: se escriben, se guardan en kilos y vuelven a salir redondas', () => {
  for (const x of [2.5, 5, 45, 52.5, 100, 135, 225, 315, 1.25]) { const kg = fromUnit(x, 'lb'); assert.equal(toUnit(kg, 'lb'), x); assert.equal(toUnit(JSON.parse(JSON.stringify(cleanSet({ kg, reps: 5 }))).kg, 'lb'), x); }
  assert.equal(withUnit(60, 'kg'), '60 kg'); assert.equal(withUnit(60, 'lb'), '132,3 lb'); assert.equal(toUnit(60, 'kg'), 60); assert.equal(fromUnit(60, 'kg'), 60);
  assert.equal(barIn(20, 'lb'), 45); assert.equal(barIn(15, 'lb'), 35); assert.equal(barIn(20, 'kg'), 20); assert.equal(barIn(0, 'lb'), 0); assert.deepEqual(platesFor(135, 45, LB_PLATES), { side: [45], rest: 0 }); assert.deepEqual(platesFor(185, 45, LB_PLATES).side, [45, 25]); assert.equal(plateKg(45, 'lb'), 20); assert.equal(plateKg(20, 'kg'), 20);
});
test('en libras el consejo propone pesos que existen en libras', () => {
  const e = BY_ID.get('bench')!, S = (lb: number, reps: number) => ({ kind: 'normal' as const, kg: fromUnit(lb, 'lb'), reps }), w = (id: string, day: number, lb: number, r: number): Workout => ({ id, name: 'x', start: Date.now() - day * 864e5, end: Date.now() - day * 864e5 + 36e5, items: [{ ex: 'bench', sets: [S(lb, r), S(lb, r)] }] }), ws = { a: w('a', 21, 175, 8), b: w('b', 14, 180, 8), c: w('c', 7, 185, 8) }, h = buildIndex(ws, id => resolve(id, {}), 80).byEx.get('bench')!;
  assert.equal(stepOf(e, h, undefined, 'lb'), 5); const v = advise(e, h, [{ kind: 'normal', reps: 8 }, { kind: 'normal', reps: 8 }], '6–8', undefined, Date.now(), 'lb'); assert.equal(v.move, 'up'); assert.match(v.title, /190 lb/); assert.match(v.why, /185 lb/); assert.equal(toUnit(v.sets[0]!.kg!, 'lb'), 190);
  // lo que se hizo en kilos se propone en un peso que se puede armar con discos de libras
  const K = (kg: number): Workout => ({ id: 'k', name: 'x', start: Date.now() - 5 * 864e5, end: Date.now(), items: [{ ex: 'bench', sets: [S(0, 0), S(0, 0)].map(() => ({ kind: 'normal' as const, kg, reps: 6 })) }] }), hk = buildIndex({ k: K(62.5) }, id => resolve(id, {}), 80).byEx.get('bench')!, q = advise(e, hk, [{ kind: 'warmup', kg: 40, reps: 8 }, { kind: 'normal', reps: 8 }], '6–8', undefined, Date.now(), 'lb'); assert.match(q.title, /140 lb × 7/); assert.match(q.why, /137,8 lb/); assert.equal(toUnit(q.sets[1]!.kg!, 'lb'), 140); assert.equal(toUnit(q.sets[0]!.kg!, 'lb'), 90); assert.equal(fit(60, 'kg'), 60); assert.equal(toUnit(fit(60, 'lb'), 'lb'), 130); assert.equal(toUnit(fit(5, 'lb'), 'lb'), 10); assert.equal(fit(fromUnit(52.5, 'lb'), 'lb'), fromUnit(52.5, 'lb'));
  const k = advise(e, h, [{ kind: 'normal', reps: 8 }], '8–12'); assert.match(k.title, /kg/); const p = cleanProfile({ unit: 'lb', platesLb: [45, 25, -1], ex: { bench: { unit: 'kg' }, squat: { unit: 'otra' } } }); assert.equal(p.unit, 'lb'); assert.deepEqual(p.platesLb, [45, 25]); assert.deepEqual(p.ex, { bench: { unit: 'kg' } }); assert.equal(cleanProfile({}).unit, undefined);
  assert.equal(goalText({ id: 'g', ex: 'bench', kg: fromUnit(225, 'lb'), reps: 5, created: 1 }, e, 'lb'), '225 lb × 5');
});
test('una ruta se guarda limpia, y si viene mal el entreno no se pierde', () => {
  const r = { sport: 'trekking', m: 6040, mv: 8160, up: 1536, dn: 67, hi: 2317, lo: 849, line: 'ukr_HwhqdA', km: [1268, 1272], top: [[1000, 300]], src: 'web', otra: 1 }, w = (route: unknown) => ({ id: 'a', name: 'X', start: T0, end: T0 + 36e5, items: [{ ex: 'trek', sets: [{ kind: 'normal', mins: 136, km: 6.04 }] }], route }), una = (x: unknown) => toData({ workouts: [w(x)] }).workouts.a;
  const { otra: _o, ...bien } = r; assert.deepEqual(una(r).route, bien); const d = toData({ workouts: [w(r)] }); assert.deepEqual(readBackup(makeBackup(d)).data.workouts.a.route, bien, 'va en el respaldo');
  for (const x of [null, 5, 'x', {}, { sport: 'volar', m: 5 }, { sport: 'correr' }, { sport: 'correr', m: -4 }, { sport: 'correr', m: 'mucho' }]) { const e = una(x); assert.equal(e.route, undefined); assert.equal(e.items[0].sets[0].km, 6.04, 'queda como entreno normal'); }
  assert.deepEqual(una({ sport: 'correr', m: 900, km: ['a', null, 300], top: 'no', src: 'marte' }).route, { sport: 'correr', m: 900, mv: 0, km: [300] });
});
test('preferencias de las rutas: se leen con cuidado y «no mostrar la partida» no se olvida', () => {
  const p = (route: unknown) => toData({ profile: { goal: 3, route } }).profile.route; assert.deepEqual(p({ voice: { correr: false, trekking: true, volar: true }, look: 'noche', flat: true, whole: false, last: 'senderismo' }), { voice: { correr: false, trekking: true }, look: 'noche', flat: true, whole: false, last: 'senderismo' }); assert.equal(p({ look: 'rosado', last: 5 }), undefined); assert.equal(p('x'), undefined); assert.equal(p({ whole: true })!.whole, true);
});
test('accesibilidad: guarda solo lo que cambió, ignora lo que no conoce, y la voz lee bien los números', () => {
  const a = (access: unknown) => toData({ profile: { goal: 3, access } }).profile.access; assert.equal(a(undefined), undefined); assert.equal(a({ size: 0, pace: 7, voice: 'sí', keys: false }), undefined); assert.deepEqual(a({ size: 2, contrast: true, long: true, voice: true, flash: true, pace: 1, keys: true, otra: 1 }), { size: 2, contrast: true, long: true, voice: true, flash: true, pace: 1, keys: true });
  assert.equal(spoken('80 kg × 8'), '80 kilos, 8 repeticiones'); assert.equal(spoken('43,1 kg × 1'), '43,1 kilos, 1 repetición'); assert.equal(spoken('135 lb × 10'), '135 libras, 10 repeticiones'); assert.equal(spoken('12 reps'), '12 repeticiones'); assert.equal(spoken('30 s'), '30 segundos'); assert.equal(spoken('20 min, 5 km'), '20 minutos, 5 kilómetros'); assert.equal(spoken('+10 kg × 6'), 'más 10 kilos, 6 repeticiones'); assert.equal(spoken(''), '');
});
