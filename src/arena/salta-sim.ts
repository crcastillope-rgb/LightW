/* Trampolín, sin dibujo: la física del salto y las reglas, para poder probarlas solas. Centímetros, segundos y grados.
   Mantener = recogerse y girar; soltar = estirarse y caer parado; deslizar = pirueta. Caer bien sube la próxima vez más alto. */
export interface SaltaEvents { /** sale del trampolín: altura que va a alcanzar */ off: number; disc: number; tuck: number; open: 0; twist: 0; /** cayó parado */ land: { q: 'perfect' | 'good' | 'plain'; name: string; pts: number; again: boolean }; flop: 0; mult: number; hoop: 0; /** superó su altura de este descanso, en metros */ high: number; record: 0; finish: 0; hint: 'hold' | 'let' | 'twist' | '' }
export const G = 1850, V0 = 1180, VTOP = 2950, MAT = 0.3, PERFECT = 12, GOOD = 34, SPIN = 620, DAMP = 9;
const TURNS = ['', 'Mortal', 'Doble mortal', 'Triple mortal', 'Cuádruple mortal', 'Quíntuple mortal', 'Séxtuple mortal'];
/** Error respecto de estar parado, de −180 a 180. */
export const off = (a: number) => a - 360 * Math.round(a / 360);
export const heightOf = (v: number) => (v * v) / (2 * G);
export function trick(flips: number, twists: number, dir: number): string { if (!flips) return twists ? (twists > 1 ? 'Doble pirueta' : 'Pirueta') : ''; const n = TURNS[Math.min(TURNS.length - 1, flips)]; return n + (dir < 0 ? ' atrás' : '') + (twists ? (twists > 1 ? ' con dos giros' : ' con giro') : ''); }
export const worth = (flips: number, twists: number) => 4 * flips * (flips + 1) + twists * (flips ? 10 : 5);
/** Truco seguido número `n` → multiplicador. */
export const multOf = (n: number) => (n >= 9 ? 5 : n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : 1);

export class SaltaSim {
  auto = true; left = Infinity; span = 60; level = 0; teach = false; best = 0; t = 0; score = 0; mult = 1; streak = 0; bestStreak = 0; tricks = 0; perfects = 0; flops = 0; discs_ = 0; /** la más alta, en cm */ peak = 0; over = false;
  phase: 'air' | 'mat' | 'flop' = 'mat'; /** avance del apoyo en la lona */ s = 0; /** altura de los pies sobre la lona */ y = 0; v = 0; vn = V0; /** giro hacia adelante (+) o atrás (−) */ a = 0; w = 0; dir = 1; hold = false; /** dedo apoyado antes de despegar: parte a girar apenas sale (−1, 0, 1) */ private want = 0; private wantTw = false; /** pirueta: grados que lleva y hasta dónde va */ tw = 0; twTo = 0; twists = 0; /** cuánto está recogido, 0–1 */ tuck = 0; /** error al caer, para enderezarse en la lona */ e0 = 0; /** golpe con el que cayó */ hit = V0; dizzy = 0; last = ''; hops = 0; discs: { y: number; got: number }[] = []; hoop: { y: number; st: 0 | 1 | -1; t: number } | null = null; private hint: SaltaEvents['hint'] = ''; private seen = 0; private plan = { n: 0, dir: 1, tw: 0 }; private rec = false; private vy = 0;
  constructor(private on: <K extends keyof SaltaEvents>(e: K, d: SaltaEvents[K]) => void, private rnd: () => number = Math.random) {}
  reset() { Object.assign(this, { t: 0, score: 0, mult: 1, streak: 0, bestStreak: 0, tricks: 0, perfects: 0, flops: 0, discs_: 0, peak: 0, over: false, phase: 'mat', s: 0.3, y: 0, v: 0, vn: this.auto ? 1700 : V0, a: 0, w: 0, dir: 1, hold: false, want: 0, wantTw: false, tw: 0, twTo: 0, twists: 0, tuck: 0, e0: 0, hit: 500, dizzy: 0, last: '', hops: 0, discs: [], hoop: null, hint: '', seen: 0, rec: false, vy: 0 }); }
  get spin() { return SPIN + Math.min(6, this.level) * 12; }
  /** Dedo abajo: `side` 1 gira hacia adelante, −1 hacia atrás. */
  press(side: number) { if (this.auto || this.over || this.hold) return; this.want = side < 0 ? -1 : 1; if (this.phase === 'air') this.tuckIn(); }
  /** ¿Hay un dedo esperando a que despegue? */ get ready() { return this.want !== 0; }
  private tuckIn() { this.hold = true; this.dir = this.want; this.want = 0; this.on('tuck', this.dir); this.show(''); }
  release() { this.want = 0; if (!this.hold) return; this.hold = false; if (this.phase === 'air') this.on('open', 0); }
  spinAround() { if (this.over) return; if (this.phase !== 'air') { this.wantTw = true; return; } if (this.twTo - this.tw > 200) return; this.twTo += 360; this.on('twist', 0); if (this.hint === 'twist') this.show(''); }
  private show(h: SaltaEvents['hint']) { if (h !== this.hint) { this.hint = h; this.on('hint', h); } }
  /** Cuánto falta para tocar la lona. */ get fall() { return (this.v + Math.sqrt(this.v * this.v + 2 * G * Math.max(0, this.y))) / G; }
  /** Con qué ángulo caería si soltara en este momento. */
  predict(): number { let a = this.a, w = this.w, t = this.fall; const h = 1 / 90; for (; t > 0; t -= h) { const d = Math.min(h, t); w += (-off(a) * this.aid - w) * Math.min(1, d * DAMP); a += w * d; } return a; }
  /** Estirado se endereza un poco solo; las primeras veces, más. */ private get aid() { return this.teach && this.tricks < 2 ? 2.4 : 1.2; }
  step(dt: number) {
    this.t += dt; this.dizzy = Math.max(0, this.dizzy - dt); if (this.left !== Infinity) this.left -= dt; if (this.auto) this.brain();
    if (this.phase === 'mat') { // la lona baja y devuelve
      this.s += dt / MAT; this.a = this.e0 * Math.max(0, 1 - this.s * 1.6); const d = Math.min(74, 20 + this.hit * 0.021); this.y = -d * Math.sin(Math.PI * Math.min(1, this.s)); this.tuck += (0 - this.tuck) * Math.min(1, dt * 14);
      if (this.over) { if (this.s > 0.5) { this.s = 0.5; } return; } if (this.s >= 1) this.jump(); return;
    }
    if (this.phase === 'flop') { this.s += dt / (MAT * 1.25); this.y = -46 * Math.sin(Math.PI * Math.min(1, this.s)); if (this.s >= 1) this.jump(); return; }
    this.vy = this.v; this.v -= G * dt; const y0 = this.y; this.y += this.v * dt; if (this.vy > 0 && this.v <= 0) this.apex();
    if (this.y > 30) { if (this.want && !this.hold) this.tuckIn(); if (this.wantTw) { this.wantTw = false; this.spinAround(); } }
    // giro: recogido gira rápido; estirado se frena y se endereza
    this.tuck += ((this.hold ? 1 : 0) - this.tuck) * Math.min(1, dt * 15); const to = this.hold ? this.dir * this.spin : -off(this.a) * this.aid; this.w += (to - this.w) * Math.min(1, dt * (this.hold ? 13 : DAMP)); this.a += this.w * dt; if (this.tw < this.twTo) this.tw = Math.min(this.twTo, this.tw + dt * 760);
    for (const d of this.discs) if (!d.got && ((y0 < d.y && this.y >= d.y) || (y0 > d.y && this.y <= d.y))) { d.got = 1; this.discs_++; this.score += this.mult; this.on('disc', this.discs_); }
    const H = this.hoop; if (H) { H.t += dt; if (!H.st && ((y0 < H.y && this.y >= H.y) || (y0 > H.y && this.y <= H.y))) { const ok = Math.abs(off(this.a)) < 42 && this.tuck < 0.5; if (ok) { H.st = 1; H.t = 0; this.score += 15 * this.mult; this.on('hoop', 0); } else if (this.v < 0) { H.st = -1; H.t = 0; } } }
    this.lesson(); if (!this.auto && this.best > 50 && !this.rec && this.score > this.best) { this.rec = true; this.on('record', 0); } if (this.y <= 0 && this.v < 0) this.touch();
  }
  private jump() {
    /* el último salto se acorta para caer antes de que termine el descanso */ const room = this.auto ? Infinity : Math.max(0.42, this.left - 0.6) * (G / 2), calm = this.vn > room; this.phase = 'air'; this.v = Math.min(this.vn, room); this.y = 0; this.a = Math.abs(this.e0) > 60 ? this.e0 : 0; this.w = this.a ? -Math.sign(off(this.a)) * 210 : 0; this.e0 = 0; this.tw = this.twTo = 0; this.twists = 0; this.hold = false; this.hops++; const h = heightOf(this.v); this.on('off', h);
    // discos en columna hasta un poco más arriba de lo que va a llegar, y a veces un aro que se pasa estirado
    this.discs = []; if (h > 230) for (let y = 230; y < h + 190; y += 118) this.discs.push({ y, got: 0 }); this.hoop = !calm && h > 620 && this.hops > (this.level ? 3 : 5) && this.rnd() < 0.5 ? { y: h * (0.5 + 0.36 * this.rnd()), st: 0, t: 0 } : null;
    const T = (2 * this.v) / G, max = Math.floor(((T - 0.34) * this.spin) / 360); this.plan = { n: Math.max(0, Math.min(max, 1 + Math.floor(this.rnd() * 3.4))), dir: this.rnd() < 0.5 ? -1 : 1, tw: this.rnd() < 0.3 && T > 1.5 ? 1 : 0 };
  }
  private apex() { if (this.y > this.peak + 25) { const was = this.peak; this.peak = this.y; if (was > 0 && this.y > 500) this.on('high', Math.round(this.y / 10) / 10); } }
  private touch() {
    const e = off(this.a), flips = Math.abs(Math.round(this.a / 360)), left = this.twTo - this.tw, tw = Math.round((left > 90 ? this.tw : this.twTo) / 360), dir = this.a < 0 ? -1 : 1; this.hit = -this.v; this.y = 0; this.hold = false; this.want = 0; this.wantTw = false; this.show('');
    if (Math.abs(e) > GOOD) { // cayó de guata, de espalda o de cabeza
      this.phase = 'flop'; this.s = 0; this.e0 = e > 0 ? 90 : -90; this.a = this.e0; this.vn = Math.max(900, this.vn * 0.62); this.flops++; this.streak = 0; this.dizzy = 1.5; if (this.mult > 1) { this.mult = 1; this.on('mult', 1); } this.last = ''; this.on('flop', 0); return;
    }
    const q = Math.abs(e) <= PERFECT && left < 90 ? 'perfect' : 'good', name = trick(flips, tw, dir), again = !!name && name === this.last; this.phase = 'mat'; this.s = 0; this.e0 = e; if (this.left <= 1 && !this.auto) { this.over = true; this.on('finish', 0); }
    if (!name) { this.vn = Math.min(1560, Math.max(this.vn + 40, V0)); if (this.vn >= 1560 && this.vn < this.hit) this.vn = this.hit * 0.97; this.on('land', { q: 'plain', name, pts: 0, again: false }); return; }
    const pts = Math.round(worth(flips, tw) * (q === 'perfect' ? 1.5 : 1) * (again ? 0.6 : 1) * this.mult); this.score += pts; this.tricks++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); if (q === 'perfect') this.perfects++; this.last = name; this.vn = Math.min(VTOP, Math.max(this.vn, this.hit) + (q === 'perfect' ? 115 : 50)); this.on('land', { q, name, pts, again }); const m = multOf(this.streak); if (m > this.mult) { this.mult = m; this.on('mult', m); }
  }
  /** Enseña de a un gesto, en el momento en que sirve. */
  private lesson() { if (this.auto || !this.teach) return; const T = this.fall; if (this.tricks < 1 && !this.hold && this.v > 0 && this.y > 60 && Math.abs(this.a) < 30) this.show('hold'); else if (this.hold && this.tricks < 2 && Math.abs(this.a) > 90 && Math.abs(off(this.predict())) < 26) this.show('let'); else if (this.hint === 'let' && !this.hold) this.show(''); else if (this.hint === 'hold' && T < 0.75) this.show(''); else if (this.tricks === 3 && !this.seen && this.v > 0 && this.y > 200) { this.seen = 1; this.show('twist'); } else if (this.hint === 'twist' && this.v < -500) this.show(''); }
  /** Juega solo: para mostrar el juego y para comprobar que siempre se puede caer bien. */
  private brain() {
    if (this.phase !== 'air') return; const P = this.plan, T = this.fall, H = this.hoop, wait = H && !H.st && this.v > 0 && this.y < H.y + 40 && H.y < heightOf(this.v) + this.y; if (!P.n) { if (P.tw && this.y > 200) { P.tw = 0; this.spinAround(); } return; }
    if (!this.hold && this.y > 40 && Math.abs(this.a) < 20 && !wait) { const n = Math.min(P.n, Math.floor(((T - 0.3) * this.spin) / 360)); if (n < 1) { P.n = 0; return; } P.n = n; this.hold = true; this.dir = P.dir; this.on('tuck', P.dir); } else if (this.hold) { if (P.tw && Math.abs(this.a) > 120) { P.tw = 0; this.spinAround(); } if (Math.abs(this.predict()) >= 360 * P.n - 3) { this.hold = false; P.n = 0; this.on('open', 0); } }
  }
  stats() { return { score: Math.round(this.score), mult: this.mult, m: Math.round(this.peak / 10) / 10, tricks: this.tricks, perfects: this.perfects, streak: this.streak, bestStreak: this.bestStreak, flops: this.flops, coins: this.discs_, part: this.mult >= 5 ? 1 : (() => { const T = [0, 2, 4, 6, 9], i = this.mult - 1; return Math.min(1, Math.max(0, (this.streak - T[i]) / (T[i + 1] - T[i]))); })() }; }
}
