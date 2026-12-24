// Movilidad y postura: qué cuenta y qué no. Que el maniquí se apoye de verdad lo revisa fisica.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import crops from '../src/assets/crops.json';
import { advise } from '../src/core/coach';
import { FACTS, HOW, ORDER, SOURCES } from '../src/core/espalda';
import { ALIAS, BY_ID, fieldsOf, LIBRARY, resolve, similar, soft } from '../src/core/exercises';
import { gradeOf } from '../src/core/grade';
import { PROGRAMS, programRoutines } from '../src/core/programs';
import { buildIndex, muscleSets } from '../src/core/stats';
import type { Workout } from '../src/core/types';
import { norm } from '../src/core/util';
import { timeline } from '../src/engine/pose';

const r = (id: string) => resolve(id, {}), MOB = LIBRARY.filter(soft), DAY = 864e5, T0 = new Date(2026, 5, 1, 19).getTime();
const W = (id: string, day: number, items: [string, any[]][]): Workout => ({ id, name: 'Prueba', start: T0 + day * DAY, end: T0 + day * DAY + 36e5, done: 1, items: items.map(([ex, sets]) => ({ ex, sets: sets.map(s => ({ kind: 'normal' as const, ...s })) })) });

test('la ficha de cada ejercicio está completa', () => {
  assert.equal(MOB.length, 7);
  for (const e of MOB) { assert.ok(e.anim && e.steps.length >= 3 && e.errors.length >= 2 && e.main.length, e.id); assert.ok(existsSync(`public/img/ex/${e.id}.webp`), 'imagen ' + e.id); assert.equal((crops as any)[e.id]?.length, 3, 'encuadre ' + e.id); assert.ok(!fieldsOf(e).includes('kg')); for (const a of [e.name, ...e.alias].map(norm)) { assert.equal(ALIAS.get(a), e.id, `«${a}» apunta a otro ejercicio`); } const T = timeline(e.anim); for (const s of T.S) assert.ok(s.cue, 'indicación en ' + e.id); }
});
test('no busca récords, no suma series de músculo y no baja la nota', () => {
  const a = W('a', 0, [['bench', [{ kg: 80, reps: 8 }]], ['bird_dog', [{ reps: 8 }]], ['side_stretch', [{ secs: 20 }]]]), b = W('b', 7, [['bench', [{ kg: 82.5, reps: 8 }]], ['bird_dog', [{ reps: 12 }]], ['side_stretch', [{ secs: 40 }]]]), ix = buildIndex({ a, b }, r, 80);
  assert.deepEqual(ix.prs.get('b')!.map(p => p.ex), ['bench']); const only = W('c', 1, [['cat_camel', [{ reps: 10 }, { reps: 10 }]]]); assert.deepEqual(muscleSets([only], r).zone, {}); assert.ok(Object.keys(muscleSets([only], r, true).zone).length > 0); assert.equal(gradeOf(b, ix, r, 80).total, 1);
  const h = ix.byEx.get('bird_dog')!, v = advise(BY_ID.get('bird_dog')!, h, [{ kind: 'normal', reps: 8 }], '8–10'); assert.equal(v.move, 'same'); assert.equal(v.sets[0]!.reps, 12, 'propone lo mismo de la última vez');
  assert.ok(similar(BY_ID.get('cat_camel')!, LIBRARY).every(soft)); assert.ok(similar(BY_ID.get('bb_row')!, LIBRARY).every(e => !soft(e)));
});
test('la rutina de espalda se suma, y cada dato de salud tiene su fuente', () => {
  const p = PROGRAMS.find(x => x.id === 'espalda')!; assert.equal(p.extra, true); const [q] = programRoutines(p, 0, id => r(id).metric); assert.equal(q.items.length, 7); assert.ok(q.items.every(i => soft(r(i.ex)))); assert.equal(q.items.find(i => i.ex === 'side_stretch')!.sets[0].secs, 20);
  for (const s of ORDER) assert.match(SOURCES[s].url, /^https:\/\//); assert.equal(new Set(ORDER).size, Object.keys(SOURCES).length); for (const f of FACTS) assert.ok(SOURCES[f.s]); for (const h of HOW) if (h.s) assert.ok(SOURCES[h.s]);
});
