/** Convierte lo que hacen los dedos en jugadas. Cada dedo se sigue por separado: con dos pulgares, levantar uno no corta el gesto del otro. */
export type Dir = 'l' | 'r' | 'u' | 'd';
interface Finger { /** dónde y cuándo bajó */ x0: number; y0: number; t0: number; /** desde dónde se mide el gesto que viene */ ax: number; ay: number; /** último lugar conocido */ x: number; y: number; t: number; /** última vez que iba rápido */ fast: number; /** hacia dónde fue el último gesto */ last?: Dir; /** ya hizo al menos uno */ did: boolean }
/** Puntos de recorrido para el primer gesto, para uno que dobla sin soltar y para repetir el mismo después de una pausa. */
export const FIRST = 20, TURN = 34, AGAIN = 26, /** quieto este rato, el mismo dedo puede repetir */ REST = 80, /** más que esto ya no es un toque */ TAP = 380;
const dirOf = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');

/** Reconoce el gesto mientras el dedo se mueve, no al soltar: así responde al instante. Un deslizamiento vale uno solo, sin importar qué tan largo sea. */
export class Swipes {
  private m = new Map<number, Finger>();
  constructor(private swipe: (d: Dir) => void, private tap: (x: number, y: number) => void) {}
  down(id: number, x: number, y: number, t: number) { this.m.set(id, { x0: x, y0: y, t0: t, ax: x, ay: y, x, y, t, fast: t, did: false }); }
  move(id: number, x: number, y: number, t: number) {
    const f = this.m.get(id); if (!f) return; const dt = Math.max(1, t - f.t), v = Math.hypot(x - f.x, y - f.y) / dt;
    // si se detuvo, el próximo gesto parte de donde quedó y puede ser el mismo de antes
    if (v > 0.12) f.fast = t; else if (f.last && t - f.fast > REST) { f.ax = f.x; f.ay = f.y; f.last = undefined; } f.x = x; f.y = y; f.t = t;
    // después de una pausa solo vale un movimiento con ganas: arrastrar el dedo despacio no cuenta
    if (f.did && !f.last && v < 0.2) { f.ax = x; f.ay = y; return; }
    // mientras sigue de largo, el punto de partida lo acompaña: seguir no repite, y desviarse un poco no cuenta
    const L = f.last; if (L && (L === 'l' ? x < f.ax : L === 'r' ? x > f.ax : L === 'u' ? y < f.ay : y > f.ay)) { f.ax = x; f.ay = y; return; }
    const dx = x - f.ax, dy = y - f.ay, d = dirOf(dx, dy); if (d === L || Math.hypot(dx, dy) < (L ? TURN : f.did ? AGAIN : FIRST)) return;
    f.last = d; f.did = true; f.ax = x; f.ay = y; f.fast = t; this.swipe(d);
  }
  up(id: number, x: number, y: number, t: number) { this.move(id, x, y, t); const f = this.m.get(id); this.m.delete(id); if (f && !f.did && t - f.t0 < TAP) this.tap(f.x0, f.y0); }
  cancel(id: number) { this.m.delete(id); }
  clear() { this.m.clear(); }
}
