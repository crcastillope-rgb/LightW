// Los juegos del descanso sin dibujo: que siempre haya cómo salir bien, que jugar mejor dé más y que el descanso mande.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as GE from '../src/arena/gestos';
import { calmDown, gapOf, RULE, SAYS } from '../src/arena/caza';
import { BALL, GH, GW, PenalSim, RUNUP, type Mode } from '../src/arena/penal-sim';
import { LANE, QuemadaSim } from '../src/arena/quemada-sim';
import { GOOD, heightOf, multOf, off, PERFECT, SaltaSim, trick, worth } from '../src/arena/salta-sim';
import { chase, smooch } from '../src/arena/tia';
import { packCard, readCard, type Card } from '../src/core/motiva';
import { merge, toData } from '../src/core/migrate';
import { encode, CLASSIC } from '../src/core/skins';
import { GAME_IDS } from '../src/core/types';
import { dayKey, startOfWeek } from '../src/core/util';
import { mirror } from '../src/engine/athlete';
import type { Pose } from '../src/engine/freepose';
import { Poser, restOf } from '../src/engine/poser';
import { joints, len, LEN, sub } from '../src/engine/solve';
import { GAMES, infoOf } from '../src/games/lista';
import { retoOf, retoOk } from '../src/games/retos';
import { lab } from './fisica';

const mod = await import(new URL('../../public/athlete.js', import.meta.url).href), L = lab(mod);
/** Azar que se puede repetir. */
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647), avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, H = 1 / 60;

// ---- trampolín ----
test('trampolín: nombres y premios, y soltar a tiempo es caer parado', () => {
  assert.equal(trick(1, 0, 1), 'Mortal'); assert.equal(trick(2, 0, -1), 'Doble mortal atrás'); assert.equal(trick(1, 1, 1), 'Mortal con giro'); assert.equal(trick(0, 0, 1), ''); assert.ok(worth(2, 0) > 2 * worth(1, 0), 'dos vueltas valen más que dos de una'); assert.deepEqual([0, 2, 4, 6, 9].map(multOf), [1, 2, 3, 4, 5]); assert.equal(off(350), -10); assert.equal(off(-725), -5);
  const S = new SaltaSim(() => {}, seeded(5)); S.auto = false; S.left = 60; S.reset(); const air = () => { while (S.phase !== 'air') S.step(H); };
  for (let i = 0; i < 2; i++) { air(); while (S.y < 40) S.step(H); S.press(1); while (S.hold && Math.abs(S.predict()) < 357) S.step(H); S.release(); while (S.phase === 'air') S.step(H); } assert.equal(S.flops, 0); assert.equal(S.tricks, 2); assert.equal(S.last, 'Mortal'); assert.ok(S.score > 0 && S.mult === 2);
  const v = S.vn; air(); while (S.y < 40) S.step(H); S.press(-1); while (S.phase === 'air') S.step(H); if (S.phase === 'flop') { assert.equal(S.mult, 1, 'si no suelta, se cae y pierde el multiplicador'); assert.ok(S.vn < v, 'y sale más bajo'); }
});
test('trampolín: el que juega solo cae siempre parado, y con más puntería se llega más alto', () => {
  const D = new SaltaSim(() => {}, seeded(9)); D.reset(); for (let i = 0; i < 60 * 300; i++) D.step(H); assert.equal(D.flops, 0, 'siempre hay cómo caer bien'); assert.ok(D.tricks > 80 && D.perfects > 60);
  const play = (err: number, seed: number) => { const r = seeded(seed), S = new SaltaSim(() => {}, r); S.auto = false; S.left = 45; S.reset(); let n = 0, late = 0, done = false; while (S.left > 0 && !S.over) { if (S.phase === 'air') { const max = Math.floor(((S.fall - 0.36) * S.spin) / 360); if (!S.hold && !done && S.y > 30 && S.v > -200 && max >= 1) { n = Math.min(max, 1 + Math.floor(r() * 3)); S.press(r() < 0.5 ? -1 : 1); late = (r() + r() - 1) * err; } if (S.hold && Math.abs(S.predict()) >= 360 * n - 3 + Math.min(0, late) * S.spin) { if (late > 0) late -= H; else { S.release(); done = true; } } } else done = false; S.step(H); } return S; };
  const good = Array.from({ length: 60 }, (_, i) => play(0.05, i * 77 + 5)), poor = Array.from({ length: 60 }, (_, i) => play(0.2, i * 77 + 5)); assert.ok(avg(good.map(s => s.score)) > 1.6 * avg(poor.map(s => s.score))); assert.ok(avg(good.map(s => s.peak)) > avg(poor.map(s => s.peak)) + 100); assert.ok(good.every(s => s.over), 'termina en la lona, a tiempo'); assert.ok(good.every(s => s.peak < 2800), 'no se pasa de la regla'); assert.ok(PERFECT < GOOD && heightOf(1180) > 300);
});

// ---- penales ----
const kicks = (style: 'varia' | 'mismo' | 'centro', seed: number, err = 40) => { const r = seeded(seed), S: PenalSim = new PenalSim(() => {}, r); S.auto = false; S.left = 60; S.reset(); let w = 0.7; const g = () => (r() + r() + r() - 1.5) / 1.5; while (S.left > 0 && !S.over) { if (S.phase === 'aim' && S.s > w) { const d = S.discs[0], s = d && r() < 0.7 ? Math.sign(d.z) : r() < 0.5 ? -1 : 1, z = style === 'mismo' ? 260 : style === 'centro' ? 0 : d && s === Math.sign(d.z) ? d.z + d.v * (RUNUP + 0.55) : s * (200 + r() * 110); S.shoot({ z: z + g() * err, y: (style === 'centro' ? 100 : d && s === Math.sign(d.z) ? d.y : 60 + r() * 130) + g() * err * 0.7, bend: style === 'varia' && S.wall !== null ? s * 200 : 0, T: 0.48 + r() * 0.2 }); w = 0.5 + r() * 0.5; } S.step(H); } return S; };
test('penales: el arquero aprende, así que variar rinde más que patear siempre igual', () => {
  assert.deepEqual([GW * 2, GH], [732, 244], 'el arco mide lo de verdad'); const rate = (l: PenalSim[]) => l.reduce((a, s) => a + s.goals, 0) / l.reduce((a, s) => a + s.shots, 0), run = (st: any) => rate(Array.from({ length: 80 }, (_, i) => kicks(st, i * 91 + 7))), v = run('varia'), m = run('mismo'), c = run('centro'); assert.ok(v > m + 0.05, `variar ${v.toFixed(2)} contra igual ${m.toFixed(2)}`); assert.ok(c < 0.3, `al medio la ataja casi siempre (${c.toFixed(2)})`); assert.ok(v > 0.55 && v < 0.95, `ni regalado ni imposible (${v.toFixed(2)})`);
});
test('penales: en cada situación hay gol posible, y no se empieza un tiro que no alcanza a terminar', () => {
  const G: Partial<Record<Mode, number[]>> = {}; const S: PenalSim = new PenalSim(e => { if (['goal', 'save', 'post', 'out', 'wall'].includes(e)) (G[S.mode] ||= []).push(e === 'goal' ? 1 : 0); }, seeded(31)); S.reset(); for (let i = 0; i < 60 * 900; i++) S.step(H); for (const m of ['discos', 'barrera', 'inquieto', 'lado', 'movil'] as Mode[]) assert.ok((G[m] || []).length > 10 && avg(G[m]!) > 0.35, `${m}: ${avg(G[m] || [0]).toFixed(2)}`);
  for (let i = 0; i < 40; i++) { const s = kicks('varia', i * 13 + 3); assert.ok(s.over && s.phase !== 'fly' && s.phase !== 'run', 'termina quieto'); assert.ok(s.b.y >= BALL - 0.01, 'la pelota no se hunde'); }
});

// ---- quemadas ----
test('quemadas: cada pelota tiene su salida, y quedarse quieto no sirve', () => {
  for (const seed of [3, 4, 8, 13, 22]) { const D = new QuemadaSim(() => {}, seeded(seed)); D.reset(); for (let i = 0; i < 60 * 400; i++) D.step(H); assert.equal(D.hits, 0, 'nunca queda sin salida'); assert.ok(D.outs > 80); } const still = new QuemadaSim(() => {}, seeded(4)); still.auto = false; still.left = 60; still.reset(); while (still.left > 0) still.step(H); assert.ok(still.hits >= 6, `quieto le dan ${still.hits}`); assert.equal(still.over, true);
  const one = (kind: 'low' | 'high' | 'mid', act: 'u' | 'd' | 'l' | '') => { const S = new QuemadaSim(() => {}, seeded(8)); S.auto = false; S.left = 60; S.reset(); S.rivals.forEach(r => (r.next = 99)); const T = 0.8; S.balls.push({ x: 700, y: 150, z: 0, vx: -700 / T, vy: ((kind === 'low' ? 26 : kind === 'high' ? 146 : 104) - 150) / T, vz: 0, mine: false, kind, lane: 0, to: 0, t: 0, st: 'fly', seen: false, spin: 0 }); let sent = false; for (let i = 0; i < 80; i++) { const b = S.balls[0]; if (act && !sent && b && (b.x - 22) / -b.vx < (act === 'l' ? 0.4 : 0.26)) { S.swipe(act); sent = true; } S.step(H); } return S.hits; };
  assert.deepEqual([one('low', ''), one('low', 'u'), one('low', 'd')], [1, 0, 1], 'baja: se salta'); assert.deepEqual([one('high', ''), one('high', 'd')], [1, 0], 'alta: se agacha'); assert.deepEqual([one('mid', ''), one('mid', 'l'), one('mid', 'u')], [1, 0, 0], 'al medio: cambio de carril, o un salto justo');
});
test('quemadas: al terminar, lo que venía cae antes de llegar y nadie más lanza', () => {
  let fell = 0; for (let seed = 1; seed <= 40; seed++) { const S = new QuemadaSim(() => {}, seeded(seed)); S.reset(); S.left = 14 + seed * 0.17; let late: typeof S.balls = []; while (S.left > 0) { const was = S.over; S.step(H); if (S.over && !was) { late = S.balls.filter(b => !b.mine && !b.seen); fell += late.length; } if (!S.over) continue; assert.ok(!S.balls.some(b => !b.mine && !b.seen && b.st === 'fly') && !S.rivals.some(r => r.st === 'wind')); for (const b of late) assert.ok(b.x > 60, `pelota en ${b.x}`); } assert.ok(S.over); } assert.ok(fell > 10, 'la prueba vio pelotas en el aire');
});
test('quemadas: tope de tres pelotas, y al enseñar el tiempo casi se detiene hasta que haces el gesto', () => {
  const S = new QuemadaSim(() => {}, seeded(12)); S.reset(); for (let i = 0; i < 60 * 120; i++) { S.step(H); assert.ok(S.ammo >= 0 && S.ammo <= 3); assert.ok(Math.abs(S.z) < LANE + 60); } const hints: string[] = [], T = new QuemadaSim((e, d) => { if (e === 'hint' && d) hints.push(d as string); }, seeded(2)); T.auto = false; T.teach = true; T.left = 60; T.reset(); assert.equal(T.ammo, 0); for (let i = 0; i < 60 * 40 && hints.length < 1; i++) T.step(H); assert.ok(['l', 'u', 'd'].includes(hints[0])); const t0 = T.t; for (let i = 0; i < 60; i++) T.step(H); assert.ok(T.t - t0 < 0.15, 'espera el gesto'); T.swipe(hints[0] as any); for (let i = 0; i < 30; i++) T.step(H); assert.ok(T.t - t0 > 0.25 && T.hits === 0, 'con el gesto sigue, sin castigo');
});

// ---- corre: la tía ----
// ---- lo que se hace un poco antes de tiempo también cuenta ----
test('trampolín: apretar sobre la lona y mantener parte girando al despegar, y soltar antes no', () => {
  const S = new SaltaSim(() => {}, seeded(3)); S.auto = false; S.left = 60; S.reset(); assert.equal(S.phase, 'mat'); S.press(-1); assert.equal(S.hold, false, 'en la lona todavía no gira'); while (S.phase !== 'air') S.step(H); while (S.y < 60) S.step(H); assert.equal(S.hold, true); assert.equal(S.dir, -1); S.release(); while (S.phase === 'air') S.step(H);
  while (S.phase !== 'air') { if (S.s < 0.5) S.press(1); else S.release(); S.step(H); } while (S.y < 90) S.step(H); assert.equal(S.hold, false); while (S.phase === 'air') S.step(H); S.spinAround(); while (S.phase !== 'air') S.step(H); while (S.y < 90) S.step(H); assert.equal(S.twTo, 360, 'la pirueta pedida en la lona sale al despegar');
});
test('penales: un tiro dibujado mientras se ve cómo terminó el anterior espera su turno, y con la pelota en el aire no se cuela otro', () => {
  const S = new PenalSim(() => {}, seeded(8)), q = { z: 200, y: 120, bend: 0, T: 0.6 }; S.auto = false; S.left = 60; S.reset(); while (S.s < 0.1) S.step(H); assert.equal(S.shoot(q), true); while (S.phase === 'run') S.step(H); assert.equal(S.shoot(q), false); while (S.phase !== 'end') S.step(H); assert.equal(S.shots, 1); while (S.s < 0.2) S.step(H); const n = S.n; S.shoot(q); assert.equal(S.n, n, 'primero se alcanza a ver qué pasó'); let t = 0; while (S.shots < 2 && t < 2) { S.step(H); t += H; } assert.equal(S.shots, 2); assert.equal(S.n, n + 1); assert.ok(t < 0.5, `salió a los ${t.toFixed(2)} s`);
});
test('quemadas: si una pelota falla se puede lanzar otra al mismo rival altiro, y un pelotazo no bota la que ibas a lanzar', () => {
  const S = new QuemadaSim(() => {}, seeded(4)); S.auto = false; S.left = 90; S.reset(); while (!S.rivals.every(r => r.st === 'idle')) S.step(H); S.rivals = S.rivals.slice(0, 1); const r = S.rivals[0]; r.next = 99; S.ammo = 3; assert.equal(S.tap(), true); while (!S.balls.some(b => b.mine)) S.step(H); r.z += 120; r.to = r.z; while (S.balls.some(b => b.mine && b.st === 'fly')) { r.next = 99; S.step(H); } assert.equal(r.st, 'idle', 'la esquivó'); while (S.cast >= 0) S.step(H); assert.ok(S.balls.some(b => b.mine), 'la pelota todavía rueda'); assert.equal(S.tap(), true, 'y se le puede lanzar otra');
  const n = S.ammo; (S as any).hurt({ st: 'fly', vx: -900, vy: 0, vz: 0 }); assert.equal(S.ammo, n + 1); assert.equal(S.cast, -1); S.tap(); assert.equal(S.cast, -1); let t = 0; while (S.cast < 0 && t < 1) { r.next = 99; S.step(H); t += H; } assert.ok(S.cast >= 0 && t < 0.5, `el toque que llegó antes de reponerse sale solo (${t.toFixed(2)} s)`);
});
test('quemadas: agacharse en el aire baja rápido sin saltarse el camino', () => {
  const S = new QuemadaSim(() => {}, seeded(4)); S.auto = false; S.left = 90; S.reset(); for (const at of [0.08, 0.2, 0.4]) { S.swipe('u'); let y = 0, top = 0, t = 0; while (S.jt < at) S.step(H); S.swipe('d'); y = S.y; while (S.y > 0 && t < 1) { S.step(H); t += H; top = Math.max(top, Math.abs(S.y - y)); y = S.y; } assert.ok(top < 22, `de un cuadro a otro se movió ${top.toFixed(0)} cm`); assert.ok(t < 0.24, `cayó en ${t.toFixed(2)} s`); S.step(H); assert.ok(S.dt >= 0, 'y al caer queda agachado'); while (S.dt >= 0) S.step(H); }
});

test('la tía: un choque la acerca, dos seguidos la dejan encima, y corriendo bien se queda atrás', () => {
  assert.ok(RULE.start + RULE.crash < 1, 'un choque solo no basta'); assert.ok(RULE.start + 2 * RULE.crash >= 1, 'dos seguidos sí'); let n = RULE.start + RULE.crash; for (let i = 0; i < 60 * 12; i++) n = calmDown(n, H, false, false); assert.ok(n + RULE.crash < 1, 'con doce segundos limpios ya se salvó'); assert.equal(calmDown(0.02, 1, false, false), 0); assert.equal(calmDown(0.5, 1, false, true), 0.5, 'aturdido no se aleja'); assert.ok(calmDown(0.8, 1, true, false) < 0.1, 'con turbo la deja botada'); assert.ok(gapOf(0) > 1200 && gapOf(1) === 60 && gapOf(0.4) > gapOf(0.6)); assert.ok(RULE.late > 5, 'no lo pilla si el descanso está por terminar'); assert.ok(SAYS.every(s => s.length < 20));
});

// ---- cuerpo ----
const short = (P: Pose) => { const J = joints(P); return [Math.max(...J.leg.map(l => len(sub(l.an, l.hip)) - (LEN.th + LEN.sh))), Math.max(...J.arm.map(a => len(sub(a.wr, a.sh)) - (LEN.ua + LEN.wr)))]; };
const MOVES: Record<string, [(x: number) => Pose, number, number]> = { absorb: [GE.absorb, 18, 60], espera: [x => GE.wait(x * 4), 60, 6], patada: [x => GE.kick(x, 1), 28, 34], festejo: [x => GE.party(x, 0), 60, 14], festejo2: [x => GE.party(x, 1), 60, 14], festejo3: [x => GE.party(x, 2), 60, 14], lamento: [x => GE.lament(x * 2), 60, 6], arquero: [x => GE.keeper(x), 60, 14], alerta: [x => GE.alert(x), 60, 14], paso: [x => GE.side(1, x, 0), 18, 24], pasoIzq: [x => GE.side(-1, x, 0), 18, 24], agacha: [x => GE.duck(x), 30, 14], lanza: [x => GE.hurl(x, 0), 30, 95], golpe: [x => GE.ouch(x, 0), 37, 45], quemado: [x => GE.out(x, 0, 1), 60, 34], tia: [x => chase(x, 1100, x, 0.5), 36, 26], beso: [x => smooch(x, x * 3, -1).him, 180, 16], besoElla: [x => smooch(x, x * 3, -1).her, 180, 16] };
for (const [name, [f, n, max]] of Object.entries(MOVES)) test(`gesto: ${name}`, () => { let q: THREE.Quaternion[] | null = null; for (let i = 0; i <= n; i++) { const P = f(i / n), p = L.probe(P), [leg, arm] = short(P), at = `en ${(i / n).toFixed(2)}`; assert.ok(leg <= 1 && arm <= 0.2, `no alcanza (${leg.toFixed(1)}, ${arm.toFixed(1)}) ${at}`); assert.ok(Math.min(...p.suela) > -2.2, `suela bajo el piso ${p.suela} ${at}`); assert.ok(p.piso > -1, `cuerpo bajo el piso ${p.piso} ${at}`); if (q) { const [d, b] = L.turn(q, p.q); assert.ok(d <= max, `${b} gira ${d.toFixed(0)}° ${at}`); } q = p.q; } });
test('mezclando gestos al vuelo, ningún brazo se da vuelta de un cuadro a otro', () => {
  const rest = restOf(mod.meta, true), bones = rest.m.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), P = new Poser(bones, rest, [new THREE.Mesh(), new THREE.Mesh()]), quat = () => bones.map(b => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(b.matrix)));
  // manos que van de atrás hacia adelante pasando pegadas al hombro: ahí el codo no sabe hacia dónde doblar
  const pose = (x: number): Pose => { const A = GE.alert(0, 0); A.a = [[-34 + 74 * x, 22 - 18 * x, 6 - 8 * x, 20], [40 - 74 * x, 4 + 18 * x, 2, 20]]; A.e = [[-0.6, 0.5 - x, 0.9], [-0.2, -0.6 + x, 1 - 1.4 * x]]; return A; }, worst = (dt: number) => { P.dt = dt; P.cut(); let q: any = null, m = 0; for (let i = 0; i <= 40; i++) { P.set(pose(i / 40)); const n = quat(); if (q) n.forEach((x, k) => (m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(x.dot(q[k])))) * 57.3))); q = n; } return m; }, a = worst(0), b = worst(H); assert.ok(b < 75 && b < a, `sin tope ${a.toFixed(0)}°, con tope ${b.toFixed(0)}°`);
  P.dt = 0; P.set(pose(0.5)); const u = quat(); P.dt = H; P.cut(); P.set(pose(0.5)); quat().forEach((x, k) => assert.ok(2 * Math.acos(Math.min(1, Math.abs(x.dot(u[k])))) * 57.3 < 6, 'quieto, da lo mismo'));
});
test('la zapatilla izquierda también se dobla en espejo', () => {
  const g = new THREE.BufferGeometry(), F = (a: number[]) => new THREE.BufferAttribute(new Float32Array(a), 3); g.setAttribute('position', F([1, 2, 3, 4, 5, 6, 7, 8, 9])); g.setAttribute('normal', F([0, 0, 1, 0, 0, 1, 0, 0, 1])); g.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1)); g.morphAttributes.position = [F([1, 1, 1, 2, 2, 2, 3, 3, 3])]; const m = mirror(g, 2); assert.deepEqual([...m.attributes.position.array], [1, 2, -3, 4, 5, -6, 7, 8, -9]); assert.deepEqual([...m.morphAttributes.position[0].array], [1, 1, -1, 2, 2, -2, 3, 3, -3]); assert.deepEqual([...g.morphAttributes.position[0].array], [1, 1, 1, 2, 2, 2, 3, 3, 3], 'el original no cambia'); assert.deepEqual([...m.index!.array], [0, 2, 1]);
});

// ---- lista, retos y récords ----
test('cinco juegos con su nombre y sus retos, y el que se sacó conserva su récord', () => {
  assert.deepEqual(GAME_IDS, ['corre', 'salta', 'penal', 'quemada', 'pega']); for (const g of GAME_IDS) { assert.ok(GAMES[g].name && GAMES[g].how && GAMES[g].icon); for (let t = 0; t < 12; t++) for (const sec of [22, 60, 180]) { const r = retoOf(g, t, sec); assert.ok(r.goal > 0 && Number.isInteger(r.goal) && r.text.length < 42, `${g}: ${r.text}`); } } assert.equal(infoOf('ritmo').name, 'Ritmo'); assert.equal(retoOk({ text: '', goal: 1, max: true, read: () => 0 }, {} as any, true), true); assert.equal(retoOk({ text: '', goal: 1, max: true, read: () => 0 }, {} as any, false), false, 'lo de no pasarse se sabe al final');
  const d = toData({ routines: {}, customs: {}, workouts: {}, body: [], profile: { games: { on: true, auto: false, last: 'ritmo', best: { corre: 900, ritmo: 140, otro: 5 }, seen: ['ritmo', 'corre'] } } }), g = d.profile.games; assert.deepEqual(g.best, { corre: 900, ritmo: 140 }); assert.notEqual(g.last, 'ritmo'); const m = merge(d, toData({ routines: {}, workouts: {}, profile: { games: { best: { ritmo: 200, penal: 300 } } } })); assert.deepEqual(m.profile.games.best, { corre: 900, ritmo: 200, penal: 300 });
});
test('ranking: los récords nuevos viajan en el enlace y los enlaces de antes se siguen leyendo', () => {
  const week = dayKey(startOfWeek(Date.now())), c: Card = { week, pts: 640, days: 3, goal: 4, on: 20, rests: 24, marks: 2, retos: 5, done: 1, streak: 6, plates: 30, best: { corre: 1200, pega: 800, ritmo: 140, salta: 2100, penal: 540, quemada: 1900 }, skin: encode(CLASSIC) }, code = packCard({ id: 'abcd1234', name: 'Fran' }, c), r = readCard('mira https://x.cl/#liga=' + code)!; assert.deepEqual(r.card, c);
  // un enlace de la 4.1 no trae los tres últimos números
  const un = (s: string) => Buffer.from(s.slice(0, -4).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'), chk = (s: string) => { let h = 5381; for (const q of s) h = (Math.imul(h, 33) ^ q.charCodeAt(0)) >>> 0; return (h % 1048576).toString(36).padStart(4, '0').slice(-4); }, old = Buffer.from(un(code).split('~').slice(0, 18).join('~')).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), o = readCard('liga=' + old + chk(old))!; assert.deepEqual(o.card.best, { corre: 1200, pega: 800, ritmo: 140 }); assert.equal(o.card.pts, 640);
});
