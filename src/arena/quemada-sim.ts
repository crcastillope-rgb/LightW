/* Quemadas, sin dibujo: tres carriles, un equipo contrario que lanza y tú que esquivas y devuelves. Centímetros y segundos.
   X = hacia los rivales, Y = arriba, Z = derecha. Cada pelota avisa antes por dónde viene: baja se salta, alta se agacha, al medio se cambia de carril. */
export interface QuemadaEvents { /** alguien toma vuelo */ wind: number; throw: 0; dodge: { fine: boolean }; hurt: 0; move: 0; jump: 0; duck: 0; land: 0; bump: 0; /** lanzaste */ fire: 0; hit: { pts: number; name: string; last: boolean }; miss: 0; ammo: number; mult: number; wave: number; empty: 0; record: 0; finish: 0; hint: 'l' | 'u' | 'd' | 'tap' | '' }
export type Swipe = 'l' | 'r' | 'u' | 'd'; export type Kind = 'mid' | 'low' | 'high';
export const LANE = 118, FAR = 740, CAST = 5, SIDE = 232, JT = 0.62, JH = 96, DT = 0.56, WIND = 0.62, HIGH = 146, MID = 104, LOW = 26;
export interface Rival { id: number; skin: number; /** lugar y hacia dónde camina */ z: number; to: number; x: number; /** listo = quieto, entra, toma vuelo, lanza, quemado */ st: 'in' | 'idle' | 'wind' | 'throw' | 'out'; t: number; next: number; lane: number; kind: Kind; seed: number; /** su lugar en la fila */ home: number; /** segundos que le quedan escapando de una pelota */ esc: number }
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; mine: boolean; kind: Kind; lane: number; /** a quién va, si es tuya */ to: number; t: number; st: 'fly' | 'roll'; seen: boolean; spin: number }
const cl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const multOf = (n: number) => (n >= 14 ? 5 : n >= 9 ? 4 : n >= 5 ? 3 : n >= 2 ? 2 : 1);

export class QuemadaSim {
  auto = true; left = Infinity; span = 60; level = 0; teach = false; best = 0; t = 0; score = 0; mult = 1; streak = 0; bestStreak = 0; outs = 0; dodges = 0; fines = 0; hits = 0; over = false; wave = 0; ammo = 1;
  lane = 0; z = 0; zv = 0; y = 0; jt = -1; private drop = false; dt = -1; stun = 0; inv = 0; /** gesto de lanzar, 0–1 */ cast = -1; slow = 0; rivals: Rival[] = []; balls: Ball[] = []; private hint: QuemadaEvents['hint'] = ''; private rec = false; private id = 0; private gap = 1.2; private pile = 0; private want: Swipe[] = []; private wt = 0; private did = new Set<string>(); private aim = -1; private lull = 0; private bt = 0; private cycle = 0; /** un toque que llegó mientras todavía estaba lanzando */ private late: { z?: number; t: number } | null = null;
  constructor(private on: <K extends keyof QuemadaEvents>(e: K, d: QuemadaEvents[K]) => void, private rnd: () => number = Math.random) {}
  reset() { Object.assign(this, { t: 0, score: 0, mult: 1, streak: 0, bestStreak: 0, outs: 0, dodges: 0, fines: 0, hits: 0, over: false, wave: 0, ammo: this.teach && !this.auto ? 0 : 1, lane: 0, z: 0, zv: 0, y: 0, jt: -1, dt: -1, stun: 0, inv: 0, cast: -1, slow: 0, rivals: [], balls: [], hint: '', rec: false, id: 0, gap: 1.1, want: [], aim: -1, lull: 0, bt: 0, cycle: 0, late: null }); this.did.clear(); this.pile = Math.floor(this.rnd() * CAST); this.enter(); }
  private r(a: number, b: number) { return a + (b - a) * this.rnd(); }
  private show(h: QuemadaEvents['hint']) { if (h !== this.hint) { this.hint = h; this.on('hint', h); } }
  /** Entra una oleada: dos al principio, después tres. */
  private enter() { this.wave++; const n = this.wave === 1 ? 2 : 3; for (let i = 0; i < n; i++) this.rivals.push({ id: ++this.id, skin: (this.pile++) % CAST, z: (i - (n - 1) / 2) * 172, to: (i - (n - 1) / 2) * 172, x: FAR + 330, st: 'in', t: -i * 0.12, next: this.r(0.5, 1.1) + i * 0.35, lane: 0, kind: 'mid', seed: this.rnd() * 6, home: (i - (n - 1) / 2) * 172, esc: 0 }); this.on('wave', this.wave); }
  swipe(s: Swipe) { if (this.auto || this.over) return; this.want = [s]; this.wt = 0.2; }
  /** Lanza al rival más cercano a ese lugar de la cancha (o al más a mano). */
  tap(z?: number, again = false): boolean { if (this.over) return false; if (this.ammo < 1) { if (!again) this.on('empty', 0); return again; } if (this.stun > 0.25 || (this.cast >= 0 && this.cast < 0.72)) { if (!again && !this.auto) this.late = { z, t: Math.max(0.35, this.stun) }; return false; } const L = this.rivals.filter(r => r.st !== 'out' && r.x < FAR + 120 && !this.balls.some(b => b.mine && b.st === 'fly' && b.to === r.id)); if (!L.length) { /* están entrando: apenas se pueda, sale */ if (!again && !this.auto) this.late = { z, t: 0.9 }; return false; } const o = z ?? this.z; const r = L.reduce((a, b) => (Math.abs(b.z - o) < Math.abs(a.z - o) ? b : a)); this.aim = r.id; this.cast = 0; this.ammo--; this.did.add('tap'); if (this.hint === 'tap') this.show(''); return true; }
  private act(s: Swipe): boolean {
    if (this.stun > 0.3) return false; if (s === 'l' || s === 'r') { const n = this.lane + (s === 'l' ? -1 : 1); if (n < -1 || n > 1) { this.zv += (s === 'l' ? -1 : 1) * 240; this.on('bump', 0); return true; } this.lane = n; this.did.add('l'); if (this.hint === 'l') this.show(''); this.on('move', 0); return true; }
    if (s === 'u') { if (this.jt >= 0) return false; this.jt = 0; this.drop = false; this.dt = -1; this.did.add('u'); if (this.hint === 'u') this.show(''); this.on('jump', 0); return true; }
    if (this.jt >= 0) { /* agacharse en el aire: baja rápido, sin saltarse el camino */ const x = this.jt / JT; if (x < 0.5) this.jt = JT * (1 - x); this.drop = true; return false; } this.dt = 0; this.did.add('d'); if (this.hint === 'd') this.show(''); this.on('duck', 0); return true;
  }
  get hard() { return cl((this.t + this.level * 12) / 70, 0, 1); }
  /** Segundos que tarda en llegar un lanzamiento. */ get flight() { return 1.02 - 0.4 * this.hard; }
  step(dt0: number) {
    this.slow = Math.max(0, this.slow - dt0); if (this.left !== Infinity) { this.left -= dt0; if (this.left <= 1.3 && !this.over) this.whistle(); } let k = this.slow > 0 ? 0.32 : 1; const H = this.lesson(); if (H < 1) k *= H; const dt = dt0 * k; this.t += dt; if (this.auto) this.brain(dt);
    if (this.late && ((this.late.t -= dt0) <= 0 || this.tap(this.late.z, true))) this.late = null; this.wt -= dt0; if (this.want.length && (this.wt <= 0 || this.act(this.want[0]))) this.want = [];
    if (this.jt >= 0) { this.jt += dt * (this.drop ? 2.3 : 1); const x = this.jt / JT; if (x >= 1) { this.jt = -1; this.y = 0; this.on('land', 0); } else this.y = 4 * JH * x * (1 - x); } if (this.dt >= 0) { this.dt += dt; if (this.dt > DT) this.dt = -1; } const to = this.lane * LANE; this.zv += ((to - this.z) * 640 - this.zv * 46) * dt; this.z += this.zv * dt; this.stun = Math.max(0, this.stun - dt); this.inv = Math.max(0, this.inv - dt);
    if (this.cast >= 0) { const a = this.cast; this.cast += dt / 0.42; if (a < 0.62 && this.cast >= 0.62) this.fire(); if (this.cast >= 1) this.cast = -1; }
    this.team(dt); this.fly(dt); if (!this.auto && this.best > 20 && !this.rec && this.score > this.best) { this.rec = true; this.on('record', 0); }
  }
  /** Pitazo final: lo que viene volando cae al piso y nadie más lanza, para que la celebración no se cruce con pelotas ni avisos. */
  private whistle() { this.over = true; this.show(''); for (const b of this.balls) if (!b.mine && b.st === 'fly' && !b.seen) { b.st = 'roll'; b.vx = (110 - b.x) * 0.7; b.vz *= 0.3; b.t = 0.9; } for (const r of this.rivals) if (r.st === 'wind') { r.st = 'idle'; r.t = 0; } this.on('finish', 0); }
  private team(dt: number) {
    const R = this.rivals, busy = R.filter(r => r.st === 'wind').length, hard = this.hard; this.gap -= dt; for (const r of R) {
      r.t += dt; if (r.st === 'out') continue; const pace = r.esc > 0 ? 430 : 150; r.esc = Math.max(0, r.esc - dt); r.z += cl(r.to - r.z, -pace * dt, pace * dt); if (r.st === 'in') { if (r.t > 0) r.x = Math.max(FAR, r.x - 430 * dt); if (r.x <= FAR) { r.st = 'idle'; r.t = 0; } continue; }
      if (r.st === 'idle') { r.next -= dt; if (Math.abs(r.to - r.z) < 4 && this.rnd() < dt * 0.7) { const alive = R.filter(q => q.st !== 'out').length, w = alive < 2 ? 170 : alive < 3 ? 66 : 40; r.to = cl(r.home + this.r(-w, w), -SIDE, SIDE); }
        if (r.next <= 0 && this.gap <= 0 && !this.over && busy < (hard > 0.55 ? 2 : 1)) { r.st = 'wind'; r.t = 0; r.to = r.z; r.kind = this.pickKind(); r.lane = this.rnd() < 0.78 ? this.lane : Math.floor(this.rnd() * 3) - 1; this.gap = (1.02 - 0.5 * hard) * this.r(0.8, 1.2); this.on('wind', r.id); } }
      else if (r.st === 'wind' && r.t >= WIND * (1 - 0.22 * hard)) { r.st = 'throw'; r.t = 0; this.launch(r); } else if (r.st === 'throw' && r.t > 0.4) { r.st = 'idle'; r.t = 0; r.next = this.r(0.5, 1.5) * (1.25 - 0.55 * hard); } }
    this.rivals = R.filter(r => r.st !== 'out' || r.t < 1.5); if (!this.rivals.some(r => r.st !== 'out')) { this.lull += dt; if (this.lull > 0.55 && !this.over) { this.lull = 0; this.rivals = this.rivals.filter(r => r.st !== 'out' || r.t < 1.2); this.enter(); } } else this.lull = 0;
  }
  private pickKind(): Kind { if (this.teach && !this.auto && this.cycle < 3) return (['mid', 'low', 'high'] as Kind[])[this.cycle++]; const q = this.rnd(); return q < 0.46 ? 'mid' : q < 0.74 ? 'low' : 'high'; }
  private launch(r: Rival) { const T = this.flight * this.r(0.92, 1.08), y1 = r.kind === 'low' ? LOW : r.kind === 'high' ? HIGH : MID, y0 = 150, x0 = r.x - 40; this.balls.push({ x: x0, y: y0, z: r.z, vx: -x0 / T, vy: (y1 - y0) / T, vz: (r.lane * LANE - r.z) / T, mine: false, kind: r.kind, lane: r.lane, to: 0, t: 0, st: 'fly', seen: false, spin: this.rnd() * 6 }); this.on('throw', 0); }
  private fire() { let r = this.rivals.find(q => q.id === this.aim && q.st !== 'out'); const T = 0.44; if (!r) { /* ya lo quemó la anterior: va al que esté más cerca */ const L = this.rivals.filter(q => q.st !== 'out' && q.x < FAR + 120); if (!L.length) { this.ammo++; return; } r = L.reduce((a, b) => (Math.abs(b.z - this.z) < Math.abs(a.z - this.z) ? b : a)); } this.balls.push({ x: 40, y: 150 + this.y, z: this.z + 24, vx: (r.x - 40) / T, vy: -26 / T, vz: (r.z - this.z - 24) / T, mine: true, kind: 'mid', lane: 0, to: r.id, t: 0, st: 'fly', seen: false, spin: 0 }); this.on('fire', 0); if (r.st === 'idle' && this.rnd() < 0.08 + 0.24 * this.hard) { const d = [-1, 1].filter(q => Math.abs(r.z + q * 104) <= SIDE + 20 && !this.rivals.some(o => o !== r && o.st !== 'out' && Math.abs(o.z - r.z - q * 104) < 80)); if (d.length) { r.to = r.z + d[Math.floor(this.rnd() * d.length)] * 104; r.esc = 0.5; } else r.to = r.z; } else if (r.st === 'idle') r.to = r.z; }
  private fly(dt: number) {
    for (const b of this.balls) {
      b.t += dt; b.spin += dt * 9; if (b.st === 'roll') { b.vy -= 980 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 17) { b.y = 17; b.vy *= -0.5; b.vx *= 0.8; b.vz *= 0.8; } continue; }
      const x0 = b.x; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.mine) { const r = this.rivals.find(q => q.id === b.to); if (r && b.x >= r.x - 26) { if (r.st !== 'out' && Math.abs(b.z - r.z) < 46) this.burn(r, b); else { b.st = 'roll'; b.vy = 60; b.vx *= 0.3; if (r.st !== 'out') this.on('miss', 0); } } else if (b.x > FAR + 260) { b.st = 'roll'; b.vx = 60; } continue; }
      // la mía es la de vuelta: se decide cuando cruza mi línea
      if (!b.seen && x0 > 22 && b.x <= 22) { b.seen = true; const near = Math.abs(b.z - this.z), low = this.dt >= 0, inWay = near < 50 && (b.kind === 'mid' ? !(low && b.y > 118) && this.y < 88 : b.kind === 'low' ? this.y < 34 : !low && this.y < 200); if (inWay && this.inv <= 0 && !this.over) this.hurt(b); else if (!this.over) { const mine = Math.abs(b.lane * LANE - this.z) < 210, tight = near < 50 || (near < 96 && Math.abs(this.zv) > 60); if (mine) { this.dodges++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); this.score += (tight ? 6 : 3) * this.mult; this.up(); if (this.ammo < 3) { this.ammo++; this.on('ammo', this.ammo); } if (tight) { this.fines++; if (near < 50) this.slow = 0.2; } this.on('dodge', { fine: tight }); } } }
      if (b.x < -260) b.st = 'roll';
    }
    this.balls = this.balls.filter(b => b.t < 3.2 && b.x > -700 && (b.st === 'fly' || b.t < 2.2));
  }
  private up() { const m = multOf(this.streak); if (m > this.mult) { this.mult = m; this.on('mult', m); } }
  private hurt(b: Ball) { this.hits++; this.streak = 0; if (this.mult > 1) { this.mult = 1; this.on('mult', 1); } this.stun = 0.62; this.inv = 1.3; b.st = 'roll'; b.vx *= -0.35; b.vy = 220; b.vz = this.r(-160, 160); if (this.cast >= 0 && this.cast < 0.62) this.ammo++; /* la que iba a lanzar no se pierde */ this.cast = -1; this.on('hurt', 0); }
  private burn(r: Rival, b: Ball) { r.st = 'out'; r.t = 0; b.st = 'roll'; b.vx *= -0.22; b.vy = 260; b.vz = this.r(-140, 140); this.outs++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak); const last = !this.rivals.some(q => q.st !== 'out'), pts = (20 + (last ? 30 : 0)) * this.mult; this.score += pts; this.on('hit', { pts, name: last ? '¡Equipo fuera!' : '¡Quemado!', last }); this.up(); }
  /** La primera vez el tiempo casi se detiene hasta que haces el gesto. */
  private lesson(): number {
    if (this.auto || !this.teach) return 1; let want: QuemadaEvents['hint'] = '', k = 1; for (const b of this.balls) if (!b.mine && b.st === 'fly' && !b.seen) { const T = (b.x - 22) / -b.vx, g = b.kind === 'mid' ? 'l' : b.kind === 'low' ? 'u' : 'd', aimed = Math.abs(b.lane * LANE - this.z) < 60; if (!aimed || this.did.has(g)) continue; if (T < 0.5) { want = g; k = 0.06; } else if (T < 0.7) k = Math.min(k, 0.4); }
    if (!want && this.ammo > 0 && !this.did.has('tap') && this.dodges > 0 && this.rivals.some(r => r.st === 'idle')) want = 'tap'; this.show(want); return k;
  }
  /** Juega solo: esquiva cada pelota con lo que corresponde y devuelve cuando puede. */
  private brain(dt: number) {
    this.bt -= dt; const aside = (b: Ball) => { const o = [-1, 1].map(s => this.lane + s).filter(l => l >= -1 && l <= 1 && !this.balls.some(q => q !== b && !q.mine && !q.seen && q.st === 'fly' && q.lane === l && Math.abs((q.x - b.x) / b.vx) < 0.4)), l = o[Math.floor(this.rnd() * o.length)]; if (l === undefined) return false; this.act(l < this.lane ? 'l' : 'r'); return true; };
    // si viene en el aire y no alcanza a saltar de nuevo, se cambia de carril
    const high = (T: number) => { const a = (this.jt + T) / JT; return 4 * JH * (a < 1 ? a * (1 - a) : (a - 1) * (2 - a)); };
    for (const b of this.balls) { if (b.mine || b.st !== 'fly' || b.seen) continue; const T = (b.x - 22) / -b.vx; if (Math.abs(b.lane * LANE - this.lane * LANE) > 60 || T > 0.46) continue; if (b.kind === 'low') { if (this.jt >= 0) { if (high(T) < 44) aside(b); } else if (T < 0.31) this.act('u'); } else if (b.kind === 'high') { if (T < 0.27 && this.dt < 0) this.act('d'); } else if (T < 0.42 && !aside(b) && this.jt < 0) this.act('d'); }
    if (this.bt <= 0 && this.ammo > 0 && this.cast < 0) { this.bt = this.r(0.5, 1.3); this.tap(this.r(-250, 250)); }
  }
  stats() { return { score: Math.round(this.score), mult: this.mult, outs: this.outs, dodges: this.dodges, fines: this.fines, hurts: this.hits, wave: this.wave, ammo: this.ammo, streak: this.streak, bestStreak: this.bestStreak, part: this.mult >= 5 ? 1 : (() => { const T = [0, 2, 5, 9, 14], i = this.mult - 1; return cl((this.streak - T[i]) / (T[i + 1] - T[i]), 0, 1); })() }; }
}
