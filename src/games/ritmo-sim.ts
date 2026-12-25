/** Ritmo: levantar cada vez más peso. Mantener el dedo baja, soltar sube, y tres luces juzgan cada repetición.
    Con más peso aparecen dos cosas nuevas: el punto muerto (tocar rápido para pasarlo) y el equilibrio (deslizar el dedo). */
import { ease } from './types';

export interface Rep { t: number; dn: number; lo: number; up: number; hi: number; /** toques para pasar el punto muerto */ stick: number; sync: number; ups: number; a?: number; b?: number; strong?: boolean; done?: boolean; passed?: boolean }
export interface RitmoEvents { time: { d: number; good: boolean }; lamps: boolean[]; load: number; fail: 0; stuck: number; push: number; free: 0; record: 0; tilt: 0 }
const EASY = [[3, 1, 1.2, 1.4], [2, 1, 1.4, 1.35], [2.4, 1, 1, 1.35]], MID = [[3, 2, 1, 1.3], [2, 0.6, 1, 1.25], [1.6, 1, 1.2, 1.25], [2, 1.5, 1.6, 1.25]], HARD = [[1.2, 0.7, 1, 1.2], [4, 1, 1.2, 1.3], [1.2, 1.6, 1, 1.2], [2, 2.4, 1.2, 1.25], [1.6, 0.5, 1.4, 1.15]];
export const STICK = 0.42, FROM_STICK = 100, FROM_TILT = 140; const LEAD = 1.7, START = 60;

export class RitmoSim {
  auto = true; kg = START; top = 0; best = 0; total = 0; valid = 0; three = 0; run = 0; fails = 0; reps: Rep[] = []; p = 0; t = 0; w = 0; held = false; tilt = 0; tv = 0; ctrl = 0; stuck: { n: number; k: number; t: number; r: Rep } | null = null; boost = 0; rec = false; private n = 0; private last = -1; private sawTilt = false;
  constructor(private on: <K extends keyof RitmoEvents>(e: K, d: RitmoEvents[K]) => void) { this.reset(); }
  reset() { Object.assign(this, { kg: START, top: 0, total: 0, valid: 0, three: 0, run: 0, fails: 0, reps: [], p: 0, t: 0, held: false, tilt: 0, tv: 0, ctrl: 0, stuck: null, boost: 0, rec: false, n: 0, last: -1 }); this.fill(); }
  active(r: Rep) { return r.dn + r.lo + r.up; }
  path(r: Rep, t: number) { const x = t - r.t; return x <= 0 ? 0 : x < r.dn ? x / r.dn : x < r.dn + r.lo ? 1 : x < this.active(r) ? 1 - (x - r.dn - r.lo) / r.up : 0; }
  at(t: number) { for (const r of this.reps) if (t >= r.t && t <= r.t + this.active(r)) return this.path(r, t); return 0; }
  cur() { return this.reps.find(r => r.t + this.active(r) + r.hi * 0.45 > this.t) || this.reps[this.reps.length - 1]; }
  /** El tempo se decide con el peso que hay al momento de agregar la repetición. */
  private fill() {
    while (this.reps.length < 2 || this.reps[this.reps.length - 1].t < this.t + 7) { const q = this.reps[this.reps.length - 1], d = this.kg, L = d < 100 ? EASY : d < 180 ? MID : HARD; let i = this.n === 0 ? 0 : (Math.random() * L.length) | 0; if (i === this.last && L.length > 1) i = (i + 1) % L.length; this.last = i; this.n++; const f = 1 - 0.3 * Math.min(1, Math.max(0, d - 80) / 220), m = L[i].map((v, j) => (j === 3 ? Math.max(1.05, v * f) : v * f)), pend = this.reps.filter(r => !r.done).length, k = d + 20 * pend; this.reps.push({ t: q ? q.t + this.active(q) + q.hi : LEAD, dn: m[0], lo: m[1], up: k >= FROM_STICK ? Math.max(1.2, m[2]) : m[2], hi: m[3], stick: k >= FROM_STICK ? Math.min(12, 4 + Math.floor((k - FROM_STICK) / 30)) : 0, sync: 0, ups: 0 }); }
  }
  press() { if (this.auto) return; if (this.stuck) { this.stuck.k++; this.on('push', this.stuck.k); return; } this.held = true; this.ctrl = 0; const r = this.cur(); if (r.a == null && Math.abs(this.t - r.t) < 1) { r.a = this.t - r.t; this.on('time', { d: r.a, good: Math.abs(r.a) <= 0.3 }); } }
  slide(x: number) { this.ctrl = Math.max(-1.3, Math.min(1.3, x / 46)); }
  release() { if (!this.held) return; this.held = false; this.ctrl = 0; const r = this.cur(); if (r.a != null && r.b == null) { r.b = this.t - (r.t + r.dn + r.lo); this.on('time', { d: r.b, good: Math.abs(r.b) <= 0.3 }); } }
  get wobbly() { return this.kg >= FROM_TILT; }
  step(dt0: number) {
    this.w += dt0; const S = this.stuck; if (S) { S.t += dt0; S.k = Math.max(0, S.k - dt0 * 1.1); if (this.auto && Math.random() < dt0 * 9) { S.k++; this.on('push', S.k); } const ok = S.k >= S.n; if (ok || S.t > 2.4) { S.r.strong = ok; S.r.passed = true; this.stuck = null; if (ok) { this.boost = 0.3; this.on('free', 0); } else { this.t = S.r.t + this.active(S.r) - 0.01; this.on('fail', 0); } } return; }
    const dt = dt0 * (this.boost > 0 ? 1.7 : 1); this.boost = Math.max(0, this.boost - dt0); this.t += dt; this.fill(); while (this.reps.length > 3 && this.reps[0].t + this.active(this.reps[0]) < this.t - 5) this.reps.shift();
    const r = this.cur(), want = this.at(this.t), x = this.t - r.t, down = this.auto ? x >= 0 && x < r.dn + r.lo : this.held;
    if (this.auto) this.p = want; else if (this.held) this.p = Math.min(1, this.p + dt / r.dn); else this.p = Math.max(0, this.p - dt / r.up);
    // equilibrio: la barra se va sola hacia un lado mientras bajas
    if (this.wobbly && down) { if (!this.sawTilt) { this.sawTilt = true; this.on('tilt', 0); } const push = Math.sin(this.w * 1.7) * 0.9 + Math.sin(this.w * 0.83 + 2) * 0.8, k = 1 + Math.min(1, (this.kg - FROM_TILT) / 160), c = this.auto ? -this.tilt * 1.6 - this.tv * 0.3 : this.ctrl * 1.5; this.tv += ((this.tilt * 2.2 + push * 1.5) * k + c * 5.2 - this.tv * 2.6) * dt; this.tilt += this.tv * dt; if (Math.abs(this.tilt) > 1.15) { this.tilt = 1.15 * Math.sign(this.tilt); this.tv = 0; } } else { this.tilt *= Math.exp(-dt * 7); this.tv = 0; }
    const ok = Math.abs(ease(this.p) - ease(want)) <= 0.17 && Math.abs(this.tilt) < 0.95; if (x > 0 && ok) { if (x < r.dn + r.lo) r.sync += dt; else if (x < this.active(r)) r.ups += dt; }
    if (r.stick && !r.passed && x >= r.dn + r.lo + r.up * STICK && x < this.active(r)) { if (r.b != null || this.auto) { this.p = this.path(r, this.t); this.held = false; this.stuck = { n: r.stick, k: 0, t: 0, r }; this.on('stuck', r.stick); } else r.passed = true; }
    for (const q of this.reps) if (!q.done && this.t > q.t + this.active(q)) this.judge(q);
  }
  private judge(r: Rep) {
    r.done = true; const L = [this.auto || r.sync / (r.dn + r.lo) >= 0.76, this.auto || (r.b != null && Math.abs(r.b) <= 0.3), r.stick ? !!r.strong : this.auto || r.ups / r.up >= 0.5], n = L.filter(Boolean).length; this.on('lamps', L);
    if (n >= 2) { this.valid++; this.run++; this.fails = 0; this.total += this.kg; if (n === 3) this.three++; if (this.kg > this.top) this.top = this.kg; if (!this.auto && !this.rec && this.best > 0 && this.kg > this.best) { this.rec = true; this.on('record', 0); } this.kg += n === 3 ? 20 : 10; if (this.auto && this.kg > 220) this.kg = START; this.on('load', this.kg); }
    else { this.run = 0; if (++this.fails >= 2 && this.kg > START) { this.fails = 0; this.kg = Math.max(START, this.kg - 20); this.on('load', this.kg); } }
  }
}
