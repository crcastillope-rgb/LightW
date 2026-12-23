// Movilidad y postura: qué cuenta y qué no, y que el maniquí se apoye de verdad en el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import crops from '../src/assets/crops.json';
import { advise } from '../src/core/coach';
import { FACTS, HOW, ORDER, SOURCES } from '../src/core/espalda';
import { ALIAS, BY_ID, fieldsOf, LIBRARY, resolve, similar, soft } from '../src/core/exercises';
import { gradeOf } from '../src/core/grade';
import { PROGRAMS, programRoutines } from '../src/core/programs';
import { buildIndex, muscleSets } from '../src/core/stats';
import type { Workout } from '../src/core/types';
import { norm } from '../src/core/util';
import { decode, geometry } from '../src/engine/athlete';
import { poseAt, timeline } from '../src/engine/pose';
import { Poser, restOf, spined } from '../src/engine/poser';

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
test('el maniquí se apoya en el piso: ni flota ni lo atraviesa', async () => {
  const A = await import(new URL('../../public/athlete.js', import.meta.url).href), buf = decode(A.data), g = (n: string) => geometry(A.meta, buf, n), body = spined(g('body')), rest = restOf(A.meta, true), bones = rest.m.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), P = new Poser(bones, rest, [new THREE.Mesh(), new THREE.Mesh()]);
  const pos = body.attributes.position, I = body.attributes.skinIndex, Wg = body.attributes.skinWeight, hand = g('hand_open').attributes.position, sole = g('shoe_sole').attributes.position, up = g('shoe_upper').attributes.position, v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();
  for (const e of MOB) { let touch = 0; const open = !['side_stretch', 'scap_squeeze', 'band_er'].includes(e.id);
    for (let k = 0; k < 8; k++) {
      P.set(poseAt(e.anim, k / 8).P); const M = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrix, rest.inv[i])); let low = 1e9; for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i); w.set(0, 0, 0); for (let j = 0; j < 4; j++) { const x = Wg.getComponent(i, j); if (x) w.addScaledVector(q.copy(v).applyMatrix4(M[I.getComponent(i, j)]), x); } assert.ok(Number.isFinite(w.y), e.id); low = Math.min(low, w.y); }
      for (const s of [0, 1]) for (const [a, m, ax] of [...(open ? [[hand, 10, 0]] : []), [sole, 15, 2], [up, 15, 2]] as [THREE.BufferAttribute, number, 0 | 2][]) for (let i = 0; i < a.count; i += 2) { v.fromBufferAttribute(a as any, i); if (s) v.setComponent(ax, -v.getComponent(ax)); low = Math.min(low, v.applyMatrix4(bones[m + 13 * s].matrix).y); }
      assert.ok(low > -1.7, `${e.id} atraviesa el piso ${low.toFixed(1)} cm en ${k}/8`); assert.ok(low < 1.2, `${e.id} flota ${low.toFixed(1)} cm en ${k}/8`); touch++;
    } assert.equal(touch, 8); }
});
