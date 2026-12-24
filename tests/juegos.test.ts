// Los movimientos del personaje de los juegos: el pie no resbala, nada atraviesa el piso y nada salta de golpe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { flip, foot, gait, jump, ready, run, runner, slide, stumble, type Runner } from '../src/arena/moves';
import { copy, type Pose } from '../src/engine/freepose';
import { joints, len, LEN, sub } from '../src/engine/solve';
import { lab } from './fisica';

const L = lab(await import(new URL('../../public/athlete.js', import.meta.url).href)), short = (P: Pose) => { const J = joints(P); return Math.max(...J.leg.map(l => len(sub(l.an, l.hip)) - (LEN.th + LEN.sh)), ...J.arm.map(a => len(sub(a.wr, a.sh)) - (LEN.ua + LEN.wr))); };
/** Dónde apoya la punta: retrocede con la pista mientras el pie está en el piso. */
const ball = (q: number[]) => { const p = (q[2] * Math.PI) / 180, t = [Math.cos(p), -Math.sin(p)], n = [Math.sin(p), Math.cos(p)]; return [q[0] + 10.5 * t[0] - 7.05 * n[0], q[1] + 10.5 * t[1] - 7.05 * n[1]]; };
for (const fat of [0, 0.5, 1]) for (const v of [330, 600, 1000, 1640, 2300]) test(`carrera a ${v} cm/s${fat ? `, guata ${fat}` : ''}`, () => {
  const G = gait(v, fat), N = 160; let last = L.probe(run(1 - 1 / N, G)), top = 0;
  // con el pie apoyado, la punta va exactamente a la velocidad de la pista
  for (let i = 1; i < 20; i++) { const a = (G.duty * i) / 20, e = 1e-4, x = ball(foot(a, G)), y = ball(foot(a + e, G)); if (foot(a, G)[2] < 0) continue; const speed = ((x[0] - y[0]) / e) * G.cad; assert.ok(Math.abs(speed - v) < v * 0.03, `resbala: ${speed.toFixed(0)} contra ${v}`); assert.ok(Math.abs(x[1]) < 0.3, `la punta no toca el piso: ${x[1].toFixed(2)}`); }
  for (let i = 0; i < N; i++) { const P = run(i / N, G), p = L.probe(P), [d, n] = L.turn(last.q, p.q); last = p; assert.ok(short(P) <= 0.35, `pierna o brazo corto por ${short(P).toFixed(2)} en ${i / N}`); assert.ok(p.piso >= -1.2, `cuerpo bajo el piso ${p.piso.toFixed(1)} en ${i / N}`); for (const s of p.suela) assert.ok(s >= -1.1 - 0.65 * fat, `suela bajo el piso ${s.toFixed(2)} en ${i / N}`); assert.ok(d <= 13, `${n} gira ${d.toFixed(0)}° de golpe en ${i / N}`); top = Math.max(top, Math.min(...p.suela)); } if (v >= 1000) assert.ok(top > 1, 'a esta velocidad tiene que haber vuelo');
});
test('salto: despega y cae con los pies en el piso, y arriba los recoge', () => {
  const H = (x: number) => 4 * 108 * x * (1 - x), a = L.probe(jump(H(0), 0)), b = L.probe(jump(H(1), 1)); assert.ok(Math.min(...a.suela) > -1.2 && Math.min(...a.suela) < 4, `despegue ${a.suela}`); assert.ok(Math.min(...b.suela) > -1.2 && Math.min(...b.suela) < 5, `caída ${b.suela}`); assert.ok(Math.min(...L.probe(jump(H(0.5), 0.5)).suela) > 100);
  let q = L.probe(jump(0, 0)).q; for (let i = 1; i <= 37; i++) { const x = i / 37, P = jump(H(x), x), p = L.probe(P), [d, n] = L.turn(q, p.q); q = p.q; assert.ok(d < 16, `${n} ${d.toFixed(0)}° en ${x.toFixed(2)}`); assert.ok(short(P) <= 0.05, `corto ${short(P).toFixed(2)} en ${x.toFixed(2)}`); assert.ok(Math.min(...p.suela) > -1.2, `suela ${p.suela} en ${x.toFixed(2)}`); }
});
test('barrida: va pegado al piso, sin hundirse', () => { for (let i = 0; i <= 36; i++) { const P = slide(i / 60, i / 36), p = L.probe(P); assert.ok(p.piso > -2.6 && p.piso < (i > 28 ? 10 : 3), `cuerpo a ${p.piso.toFixed(1)} en ${i}`); assert.ok(Math.min(...p.suela) > -1.5, `suela ${p.suela}`); assert.ok(short(P) <= 0.05); assert.ok(joints(P).hd[1] < 92, 'pasa bajo la valla'); } });
test('tropiezo y mezcla: ni saltos bruscos ni pies bajo el piso en todo el choque', () => {
  const S: Runner = { u: 0.1, v: 1300, w: 0, fat: 0, jump: 0, slide: 0, jx: 1, sx: 1, tx: 0, y: 0, side: 1, joy: 0 }, dt = 1 / 60; let q = L.probe(runner(S)).q; for (let i = 0; i < 260; i++) { S.w += dt; S.v += ((i < 45 ? 650 : 1300) - S.v) * dt * (i < 45 ? 6 : 1.7); S.fat += ((i < 70 ? 1 : 0) - S.fat) * dt * 6; S.u += dt * gait(S.v, S.fat).cad; S.tx = i < 45 ? i / 45 : 0; const P = runner(S), p = L.probe(P), [d, n] = L.turn(q, p.q); q = p.q; assert.ok(d < 40, `${n} gira ${d.toFixed(0)}° en el cuadro ${i}`); assert.ok(Math.min(...p.suela) > -1.6, `suela ${p.suela} en ${i}`); assert.ok(short(P) < 1.2, `corto ${short(P).toFixed(1)} en ${i}`); }
  const P = run(0.3, gait(1200)), c = copy(P); assert.deepEqual(stumble(P, 0), c, 'sin choque no cambia nada'); assert.deepEqual(flip(flip(c)), c); assert.ok(L.probe(ready(1)).suela.every(s => s > -1 && s < 1.5), 'parado con los dos pies en el piso');
});
