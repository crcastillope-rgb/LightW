/* Skins: cómo se ve tu personaje en los juegos. Todo es propio de LightW: ni marcas, ni equipos, ni personajes de nadie.
   Una skin son pocas letras (qué piezas lleva), así cabe en un código para pasársela a un amigo.
   Las listas solo crecen por el final: el código guarda la posición de cada pieza. */

export type Slot = 'body' | 'top' | 'low' | 'pat' | 'shoe' | 'head' | 'back' | 'trail';
export interface Skin { body: string; top: string; low: string; pat: string; /** principal, segundo y detalle: posición en COLORS */ c: [number, number, number]; shoe: string; head: string; back: string; trail: string; name: string }
export interface Piece { id: string; name: string; /** disponible desde el principio */ free?: boolean; /** 1 común, 2 especial, 3 de lujo: las mejores aparecen más adelante */ lv?: 1 | 2 | 3 }
/** Datos de la ropa que entiende la tarjeta gráfica (arena/wear). */
export interface Suit { /** corte de arriba: 0 nada, 1 musculosa, 2 polera, 3 manga larga */ top: number; /** corte de abajo: 0 nada, 1 short, 2 calza corta, 3 calza larga */ low: number; pat: number; c: [string, string, string]; /** cuánto brillan los detalles */ neon: number; rough: number; metal: number }
export interface Trail { colors: string[]; /** trozos por segundo, tamaño, impulso hacia arriba, peso y cuánto duran */ n: number; s: number; up: number; g: number; T: number; v: number }
export interface Look { body: { base: string; main: string; help: string; hold: string; rough: number; metal: number; glow: number }; suit: Suit; c: [string, string, string]; shoe: { upper: string; sole: string; sock: string; glow: number }; band: string; gloves?: string; head: string; back: string; trail: Trail }

export const COLORS: [string, string][] = [
  ['Coral', '#ff5263'], ['Violeta', '#6a47e6'], ['Papel', '#f6effc'], ['Noche', '#241440'], ['Oro', '#ffc83d'], ['Lava', '#ff4a1c'], ['Mandarina', '#ff8a1f'], ['Limón', '#ffe14a'],
  ['Lima', '#b6f03c'], ['Palta', '#6fa51f'], ['Bosque', '#1f6b3a'], ['Menta', '#5ff0c0'], ['Turquesa', '#14c8c0'], ['Cielo', '#4cc4ff'], ['Cobalto', '#1f5bff'], ['Abismo', '#0f2a75'],
  ['Lavanda', '#b7a1ff'], ['Uva', '#7a1fa8'], ['Fucsia', '#ff3fa4'], ['Chicle', '#ff9ad0'], ['Frutilla', '#d91f45'], ['Vino', '#6b0f2f'], ['Cobre', '#c8683a'], ['Chocolate', '#5a3222'],
  ['Arena', '#e8cf9a'], ['Crema', '#fff2cf'], ['Hueso', '#e9e2d3'], ['Cemento', '#8d8a99'], ['Grafito', '#3f3b4b'], ['Carbón', '#1a191f'], ['Hielo', '#d6f3ff'], ['Acero', '#b9c3d4'],
];
const L = (l: [string, string, (0 | 1 | 2 | 3)?][]): Piece[] => l.map(([id, name, lv]) => ({ id, name, ...(lv ? { lv: lv as 1 } : { free: true }) }));
export const PIECES: Record<Slot, Piece[]> = {
  body: L([['anatomia', 'Anatomía'], ['yeso', 'Yeso'], ['greda', 'Greda'], ['tono1', 'Tono 1'], ['tono2', 'Tono 2'], ['tono3', 'Tono 3'], ['tono4', 'Tono 4'], ['noche', 'Noche'], ['menta', 'Menta', 1], ['chicle', 'Chicle', 1], ['marciano', 'Marciano', 1], ['hielo', 'Hielo', 2], ['bronce', 'Bronce', 2], ['cromo', 'Cromo', 3], ['oro', 'Oro', 3], ['magma', 'Magma', 3], ['neon', 'Neón', 3]]),
  top: L([['nada', 'Sin nada'], ['musculosa', 'Musculosa'], ['polera', 'Polera'], ['manga', 'Manga larga']]),
  low: L([['nada', 'Sin nada'], ['short', 'Short'], ['media', 'Calza corta'], ['larga', 'Calza larga']]),
  pat: L([['liso', 'Liso'], ['franjas', 'Franjas'], ['costados', 'Costados'], ['banda', 'Banda'], ['rayo', 'Rayo', 1], ['mitades', 'Mitades'], ['damero', 'Damero'], ['lunares', 'Lunares'], ['camuflaje', 'Camuflaje', 1], ['tigre', 'Tigre', 2], ['llamas', 'Llamas', 2], ['grietas', 'Grietas de lava', 3], ['galaxia', 'Galaxia', 3], ['escamas', 'Escamas', 2], ['reflectante', 'Chaleco reflectante', 1], ['trama', 'Trama'], ['zigzag', 'Zigzag'], ['rombos', 'Rombos', 1], ['circuito', 'Circuito', 3], ['manchas', 'Manchas', 1], ['sandia', 'Sandía', 2]]),
  shoe: L([['clasica', 'Clásicas'], ['combi', 'Combinadas'], ['blancas', 'Blancas'], ['negras', 'Negras'], ['dos', 'Bicolor'], ['luz', 'Con luz', 2], ['doradas', 'Doradas', 3], ['lava', 'De lava', 3]]),
  head: L([['nada', 'Sin nada'], ['cintillo', 'Cintillo'], ['gorro', 'Gorro de lana'], ['jockey', 'Jockey'], ['reves', 'Jockey al revés'], ['gato', 'Orejas de gato', 1], ['cuernos', 'Cuernos', 2], ['antenas', 'Antenas', 1], ['corona', 'Corona', 3], ['aureola', 'Aureola', 2], ['mohicano', 'Mohicano', 1], ['audifonos', 'Audífonos', 1], ['visor', 'Visor', 1], ['minero', 'Casco de minero', 1], ['astronauta', 'Casco espacial', 3], ['ninja', 'Ninja', 2], ['dino', 'Cresta de dinosaurio', 2], ['aleta', 'Aleta de tiburón', 2], ['helice', 'Gorro con hélice', 2], ['chupalla', 'Chupalla', 1], ['fiesta', 'Gorro de fiesta', 1], ['conejo', 'Orejas de conejo', 2], ['huevo', 'Huevo frito', 2]]),
  back: L([['nada', 'Sin nada'], ['capa', 'Capa', 2], ['jet', 'Mochila cohete', 3], ['alas', 'Alas', 3], ['caparazon', 'Caparazón', 2], ['bandera', 'Bandera', 1], ['disco', 'Disco de 20', 1], ['globo', 'Globo', 1], ['cola', 'Cola', 1], ['mariposa', 'Alas de mariposa', 3], ['cuerda', 'Llave de cuerda', 2]]),
  trail: L([['polvo', 'Polvo'], ['chispas', 'Chispas', 1], ['burbujas', 'Burbujas', 1], ['hojas', 'Hojas', 1], ['confeti', 'Confeti', 2], ['estrellas', 'Estrellas', 2], ['nieve', 'Nieve', 1], ['fuego', 'Fuego', 3]]),
};
export const SLOTS = Object.keys(PIECES) as Slot[], SLOT_NAMES: Record<Slot, string> = { body: 'Cuerpo', top: 'Arriba', low: 'Abajo', pat: 'Estampado', shoe: 'Zapatillas', head: 'Cabeza', back: 'Espalda', trail: 'Estela' };
/** Lo que se gana entrenando, escrito «lugar.pieza». */
export const key = (s: Slot, id: string) => s + '.' + id;
export const LOCKED: { key: string; slot: Slot; piece: Piece }[] = SLOTS.flatMap(s => PIECES[s].filter(p => !p.free).map(p => ({ key: key(s, p.id), slot: s, piece: p })));
export const pieceOf = (k: string) => { const [s, id] = k.split('.') as [Slot, string], piece = PIECES[s]?.find(p => p.id === id); return piece ? { slot: s, piece } : null; };
export const has = (own: string[], s: Slot, id: string) => !!PIECES[s].find(p => p.id === id)?.free || own.includes(key(s, id));
export const CLASSIC: Skin = { body: 'anatomia', top: 'nada', low: 'nada', pat: 'liso', c: [1, 3, 2], shoe: 'clasica', head: 'nada', back: 'nada', trail: 'polvo', name: 'Clásica' };

// ---- de la skin a lo que se dibuja ----
const plain = (base: string, rough = 0.5, metal = 0): Look['body'] => ({ base, main: base, help: base, hold: base, rough, metal, glow: 0 });
const BODY: Record<string, Look['body']> = {
  anatomia: { base: '#d8d1e2', main: '#ff4d5e', help: '#ff9aa6', hold: '#a98bff', rough: 0.46, metal: 0, glow: 1 }, yeso: plain('#e9e3f0'), greda: plain('#c9825c', 0.62), tono1: plain('#f0c8a6', 0.55), tono2: plain('#d39c70', 0.55), tono3: plain('#a06640', 0.55), tono4: plain('#643c28', 0.5), noche: plain('#33254f', 0.38), menta: plain('#8fe6c8'), chicle: plain('#ffa6cf'), marciano: plain('#8ad64a'),
  hielo: plain('#cdeeff', 0.14, 0.12), bronce: plain('#b8713a', 0.34, 0.85), cromo: plain('#e4e8f2', 0.16, 1), oro: plain('#ffc64a', 0.24, 0.95), magma: { base: '#2c1518', main: '#ff5a1c', help: '#ff8a2a', hold: '#b3301c', rough: 0.55, metal: 0, glow: 1.7 }, neon: { base: '#1d1236', main: '#2ff3ff', help: '#ff3fd0', hold: '#8b5cff', rough: 0.3, metal: 0.2, glow: 1.4 },
};
const GLOWS = new Set(['rayo', 'llamas', 'grietas', 'galaxia', 'circuito', 'reflectante']);
const TRAILS: Record<string, (c: [string, string, string]) => Trail> = {
  polvo: () => ({ colors: ['#8f6bff', '#b7a1ff'], n: 0, s: 5, up: 90, g: 900, T: 0.4, v: 130 }), chispas: () => ({ colors: ['#ffc83d', '#fff2cf', '#ff8a1f'], n: 26, s: 3.6, up: 150, g: 900, T: 0.45, v: 90 }), burbujas: () => ({ colors: ['#d6f3ff', '#4cc4ff', '#ffffff'], n: 12, s: 7, up: 70, g: -120, T: 0.9, v: 40 }), hojas: () => ({ colors: ['#6fa51f', '#b6f03c', '#1f6b3a'], n: 13, s: 7, up: 120, g: 260, T: 0.95, v: 80 }),
  confeti: () => ({ colors: ['#ff5263', '#ffc83d', '#5ff0c0', '#4cc4ff', '#f6effc'], n: 24, s: 5.5, up: 190, g: 420, T: 0.9, v: 100 }), estrellas: c => ({ colors: ['#fff2cf', c[2], '#ffffff'], n: 18, s: 5, up: 60, g: 0, T: 0.7, v: 50 }), nieve: () => ({ colors: ['#ffffff', '#d6f3ff'], n: 20, s: 4.6, up: 110, g: 300, T: 0.8, v: 80 }), fuego: () => ({ colors: ['#ff4a1c', '#ff8a1f', '#ffe14a'], n: 34, s: 7.5, up: 100, g: -260, T: 0.42, v: 40 }),
};
const at = (s: Slot, id: string) => Math.max(0, PIECES[s].findIndex(p => p.id === id));
export function lookOf(k: Skin = CLASSIC): Look {
  const c = k.c.map(i => (COLORS[i] || COLORS[0])[1]) as [string, string, string], body = BODY[k.body] || BODY.anatomia, bare = k.top === 'nada' && k.low === 'nada';
  const shoe = ({ clasica: { upper: '#f6effc', sole: '#8f6bff', sock: '#6a5296', glow: 0 }, combi: { upper: c[0], sole: c[2], sock: c[1], glow: 0 }, blancas: { upper: '#ffffff', sole: c[2], sock: '#ece6f5', glow: 0 }, negras: { upper: '#1f1b26', sole: c[2], sock: '#2a2533', glow: 0 }, dos: { upper: c[1], sole: c[0], sock: c[2], glow: 0 }, luz: { upper: '#231a33', sole: c[2], sock: '#33254f', glow: 1.5 }, doradas: { upper: '#ffc83d', sole: '#fff2cf', sock: '#8a5a12', glow: 0.12 }, lava: { upper: '#2c1518', sole: '#ff5a1c', sock: '#5a1c14', glow: 1.6 } } as Record<string, Look['shoe']>)[k.shoe] || { upper: '#f6effc', sole: '#8f6bff', sock: '#6a5296', glow: 0 };
  return { body, c, suit: { top: at('top', k.top), low: at('low', k.low), pat: at('pat', k.pat), c, neon: GLOWS.has(k.pat) ? 1 : 0, rough: body.rough, metal: body.metal }, shoe, band: bare ? '#6a47e6' : c[2], head: k.head, back: k.back, trail: (TRAILS[k.trail] || TRAILS.polvo)(c) };
}

// ---- código para compartir ----
const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', SIZE: [Slot | 'c0' | 'c1' | 'c2', number][] = [['body', 5], ['top', 2], ['low', 2], ['pat', 5], ['c0', 5], ['c1', 5], ['c2', 5], ['shoe', 4], ['head', 6], ['back', 5], ['trail', 4]];
/** Letra de control: cambia si se cambia cualquier letra o si se dan vuelta dos seguidas. */
const guard = (o: string) => [...o].reduce((a, x) => ((a << 1) ^ (a & 16 ? 37 : 0)) ^ AB.indexOf(x), 5);
/** Diez letras más una de control: «LW-7F3KQ-2A9QTB». */
export function encode(k: Skin): string {
  let b = ''; for (const [f, n] of SIZE) b += (f[0] === 'c' && f.length === 2 ? k.c[+f[1]] : at(f as Slot, (k as any)[f])).toString(2).padStart(n, '0').slice(-n); b = b.padEnd(50, '0'); let o = ''; for (let i = 0; i < 50; i += 5) o += AB[parseInt(b.slice(i, i + 5), 2)]; return `LW-${o.slice(0, 5)}-${o.slice(5)}${AB[guard(o)]}`;
}
/** Null si el código está mal escrito. Perdona minúsculas, espacios y las letras que se confunden. */
export function decode(text: string): Skin | null {
  const t = String(text || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^LW/, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); if (t.length !== 11 || [...t].some(x => !AB.includes(x))) return null; const o = t.slice(0, 10); if (AB[guard(o)] !== t[10]) return null;
  const b = [...o].map(x => AB.indexOf(x).toString(2).padStart(5, '0')).join(''), v: any = {}, c: number[] = []; let i = 0; for (const [f, n] of SIZE) { const x = parseInt(b.slice(i, i + n), 2); i += n; if (f[0] === 'c' && f.length === 2) c.push(x); else { const p = PIECES[f as Slot][x]; if (!p) return null; v[f] = p.id; } } const k = { ...v, c, name: '' } as Skin; k.name = nameFor(k); return k;
}
export function cleanSkin(x: any): Skin | null { if (!x || typeof x !== 'object' || !Array.isArray(x.c)) return null; const k: any = { c: [0, 1, 2].map(i => (Number.isInteger(x.c[i]) && COLORS[x.c[i]] ? x.c[i] : CLASSIC.c[i])), name: String(x.name || 'Sin nombre').slice(0, 40) }; for (const s of SLOTS) k[s] = PIECES[s].some(p => p.id === x[s]) ? x[s] : CLASSIC[s]; return k; }
export const sameSkin = (a: Skin, b: Skin) => encode(a) === encode(b);

// ---- generador ----
interface Theme { id: string; nouns: string[]; tails: string[]; colors: [number, number, number][]; pat: string[]; top?: string[]; low?: string[]; body?: string[]; head: string[]; back: string[]; shoe?: string[]; trail: string[] }
const T = (id: string, nouns: string, tails: string, colors: [number, number, number][], pat: string, head: string, back: string, trail: string, o: { top?: string; low?: string; body?: string; shoe?: string } = {}): Theme => { const w = (s: string) => s.split(' '), q = (s: string) => s.split('|'); return { id, nouns: q(nouns), tails: q(tails), colors, pat: w(pat), head: w(head), back: w(back), trail: w(trail), ...(o.top ? { top: w(o.top) } : {}), ...(o.low ? { low: w(o.low) } : {}), ...(o.body ? { body: w(o.body) } : {}), ...(o.shoe ? { shoe: w(o.shoe) } : {}) }; };
/** Cada tema junta colores que se llevan bien con piezas que cuentan la misma historia. */
export const THEMES: Theme[] = [
  T('minero', 'Turno|Pique|Veta|Cobre|Tronadura', 'de noche|del norte|chico|sin fin|de la madrugada', [[6, 15, 2], [7, 14, 2], [22, 28, 7], [6, 28, 30]], 'reflectante costados franjas', 'minero jockey', 'disco cuerda nada', 'chispas polvo', { top: 'manga polera', low: 'larga', shoe: 'negras luz' }),
  T('volcan', 'Volcán|Magma|Erupción|Lava|Fumarola', 'con sueño|con apuro|sin control|del sur|a las siete', [[29, 21, 5], [5, 29, 4], [20, 3, 6]], 'grietas llamas rayo mitades', 'cuernos mohicano cintillo', 'capa jet nada', 'fuego chispas', { body: 'noche magma greda', shoe: 'lava negras', low: 'larga media' }),
  T('mar', 'Ola|Marea|Jaiba|Congrio|Tiburón', 'con viento|de martes|en marcha|de puerto|al galope', [[13, 15, 30], [12, 15, 25], [14, 30, 7]], 'escamas franjas zigzag trama', 'aleta gorro visor', 'cola globo nada', 'burbujas polvo', { body: 'yeso hielo noche tono2', low: 'media short' }),
  T('bosque', 'Pudú|Copihue|Boldo|Queltehue|Monito del monte', 'turbo|en patines|al trote|del cerro|con mochila', [[10, 24, 6], [9, 23, 25], [10, 9, 4]], 'camuflaje manchas lunares rombos', 'gato conejo gorro chupalla', 'cola bandera caparazon nada', 'hojas polvo', { body: 'greda tono3 yeso menta' }),
  T('dulce', 'Chicle|Berlín|Alfajor|Caluga|Algodón', 'de frambuesa|con crema|a chorro|de feria|sin freno', [[19, 11, 2], [18, 25, 11], [19, 16, 7]], 'lunares trama rombos damero', 'conejo helice fiesta', 'globo mariposa nada', 'burbujas confeti', { body: 'chicle menta yeso', shoe: 'blancas combi dos' }),
  T('noche', 'Cometa|Eclipse|Planeta|Satélite|Órbita', 'de medianoche|de bolsillo|en picada|a pilas|de Atacama', [[15, 17, 7], [3, 18, 13], [17, 15, 11]], 'galaxia trama rayo', 'astronauta antenas aureola visor', 'jet capa nada', 'estrellas polvo', { body: 'noche neon hielo', top: 'manga polera', low: 'larga', shoe: 'luz negras' }),
  T('robot', 'Tuerca|Voltio|Enchufe|Tornillo|Robot', 'con wifi|de segunda mano|con sobrecarga|a cuerda|sin aceite', [[31, 28, 13], [28, 31, 5], [27, 29, 8]], 'circuito costados mitades', 'antenas audifonos visor', 'cuerda jet nada', 'chispas polvo', { body: 'cromo bronce noche', shoe: 'luz negras' }),
  T('realeza', 'Rey|Conde|Marquesa|Duque|Majestad', 'del lunes|de la barra|sin trono|del pasillo|de la polea', [[17, 4, 2], [21, 4, 25], [14, 4, 2]], 'rombos costados banda liso', 'corona aureola', 'capa alas nada', 'estrellas confeti polvo', { body: 'yeso oro tono1', shoe: 'doradas combi', low: 'larga media' }),
  T('retro', 'Casete|Aeróbica|Patín|Neón|Calentador', 'de los 80|a todo volumen|en estéreo|de VHS|fosforescente', [[18, 12, 7], [12, 17, 7], [6, 18, 13]], 'zigzag damero franjas mitades', 'cintillo audifonos visor', 'mariposa nada', 'confeti polvo', { top: 'musculosa polera', low: 'media larga', shoe: 'blancas dos combi' }),
  T('fonda', 'Ramada|Cueca|Volantín|Empanada|Organillo', 'de septiembre|con pebre|de tarde|con zapateo|sin receta', [[20, 14, 2], [2, 20, 14], [14, 2, 20]], 'mitades franjas banda rombos', 'chupalla fiesta', 'bandera globo nada', 'confeti polvo'),
  T('completo', 'Completo|Churrasco|Italiano|Sopaipilla|Chacarero', 'con todo|de medianoche|sin mayo|para llevar|doble', [[20, 9, 25], [9, 20, 25], [6, 9, 25]], 'zigzag franjas mitades llamas', 'huevo helice jockey', 'globo cuerda nada', 'confeti polvo', { body: 'greda tono2 yeso' }),
  T('hielo', 'Cordillera|Ventisquero|Pingüino|Glaciar|Escarcha', 'de julio|en chalas|con frío|a toda|de Aysén', [[30, 14, 5], [2, 13, 15], [30, 15, 6]], 'zigzag rombos manchas trama', 'gorro aureola', 'capa bandera nada', 'nieve polvo', { body: 'hielo yeso', top: 'manga', low: 'larga', shoe: 'blancas luz' }),
  T('abeja', 'Abeja|Chaqueta amarilla|Abejorro|Zumbido|Panal', 'con apuro|del jardín|sin reina|en turno|a mil', [[4, 29, 2], [7, 23, 25], [29, 7, 30]], 'franjas damero', 'antenas', 'alas mariposa nada', 'chispas polvo', { low: 'media short', shoe: 'negras' }),
  T('dino', 'Dinosaurio|Lagarto|Iguana|Reptil|Fósil', 'de oficina|con sueño|a la sombra|de planta|sin correa', [[9, 8, 6], [12, 10, 7], [17, 8, 6]], 'escamas lunares manchas', 'dino cuernos', 'cola caparazon nada', 'hojas polvo', { body: 'marciano menta noche', shoe: 'combi dos' }),
  T('ninja', 'Sombra|Sigilo|Humo|Eclipse|Silencio', 'de patio|de pasillo|en puntillas|sin zapatos|de reojo', [[29, 28, 20], [3, 29, 12], [29, 15, 8]], 'banda costados liso', 'ninja cintillo', 'capa nada', 'polvo estrellas', { body: 'noche tono4 tono2', top: 'manga', low: 'larga', shoe: 'negras luz' }),
  T('sandia', 'Sandía|Tuna|Chirimoya|Melón|Guinda', 'de feria|de verano|sin pepas|con harina|de Paine', [[20, 10, 29], [18, 9, 29], [0, 10, 3]], 'sandia lunares', 'helice jockey chupalla', 'globo nada', 'hojas confeti polvo', { shoe: 'dos combi' }),
  T('tigre', 'Tigre|Puma|Gato|Colocolo|Quiltro', 'en rebaja|de tejado|sin correa|del barrio|de peluche', [[6, 29, 25], [2, 29, 18], [24, 23, 5]], 'tigre manchas', 'gato', 'cola nada', 'polvo chispas', { body: 'tono2 yeso greda', shoe: 'combi negras' }),
  T('vaca', 'Vaca|Ternero|Lechera|Corral|Establo', 'espacial|a motor|del fundo|con chalas|de carrera', [[2, 29, 19], [25, 23, 19]], 'manchas', 'cuernos conejo chupalla', 'cola jet nada', 'hojas polvo', { shoe: 'negras blancas' }),
  T('piñata', 'Piñata|Serpentina|Carnaval|Cumbia|Cumpleaños', 'sin invitación|hasta tarde|de sorpresa|a medianoche|con torta', [[18, 7, 13], [6, 12, 18], [13, 18, 7]], 'zigzag lunares damero trama', 'fiesta helice', 'globo mariposa nada', 'confeti', { shoe: 'dos combi blancas' }),
  T('clasico', 'Lunes|Martes|Descanso|Repetición|Calentamiento', 'de pierna|sin excusas|a tiempo|con barra|de tirón', [[1, 3, 0], [0, 3, 2], [16, 3, 0], [3, 1, 0]], 'costados rayo liso banda mitades', 'cintillo jockey reves audifonos', 'disco nada', 'polvo chispas', { body: 'anatomia yeso noche', low: 'short media' }),
];
export type Rnd = () => number;
/** Azar que se puede repetir: con la misma semilla sale siempre lo mismo. */
export function seeded(s: string | number): Rnd { let h = 1779033703; for (const c of String(s)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = <T,>(l: T[], r: Rnd): T => l[Math.min(l.length - 1, Math.floor(r() * l.length))];
export const title = (t: Theme, r: Rnd) => `${pick(t.nouns, r)} ${pick(t.tails, r)}`;
/** Nombre para una skin que llegó por código: el del tema al que más se parece. */
export function nameFor(k: Skin): string { const pts = (t: Theme) => (t.colors.some(c => c.every((x, i) => x === k.c[i])) ? 4 : 0) + (t.pat.includes(k.pat) ? 2 : 0) + (k.head !== 'nada' && t.head.includes(k.head) ? 3 : 0) + (k.back !== 'nada' && t.back.includes(k.back) ? 2 : 0), b = [...THEMES].sort((x, y) => pts(y) - pts(x))[0]; return title(b, seeded(encode(k))); }
/** Una skin nueva con lo que la persona tiene. `keep` = partes que no quiere que cambien. */
export function generate(own: string[], r: Rnd = Math.random, keep: Partial<Skin> = {}, last?: string): Skin & { theme: string } {
  // salen más los temas en los que ya tienes piezas propias
  const ok = (s: Slot, l: string[] = []) => l.filter(id => has(own, s, id)), W = THEMES.filter(t => t.id !== last).map(t => ({ t, w: 1 + 0.8 * (ok('pat', t.pat).length > 0 ? 1 : 0) + 1.4 * ok('head', t.head).filter(x => !PIECES.head.find(p => p.id === x)!.free).length + 1.2 * ok('back', t.back).filter(x => x !== 'nada').length + ok('trail', t.trail).filter(x => x !== 'polvo').length * 0.6 })); let q = r() * W.reduce((a, x) => a + x.w, 0); const t = (W.find(x => (q -= x.w) <= 0) || W[0]).t;
  const any = (s: Slot, l: string[] | undefined, or: string[]): string => { const o = ok(s, l); return pick(o.length ? o : ok(s, or), r); }, some = (s: Slot, l: string[], p: number, or: string[]): string => { const o = ok(s, l).filter(x => x !== 'nada'); return o.length ? (r() < p ? pick(o, r) : 'nada') : r() < 0.45 ? pick(ok(s, or), r) : 'nada'; };
  const k: Skin = { body: any('body', t.body, ['yeso', 'tono1', 'tono2', 'tono3', 'tono4', 'noche', 'greda', 'anatomia']), top: any('top', t.top, ['musculosa', 'polera', 'manga']), low: any('low', t.low, ['short', 'media', 'larga']), pat: any('pat', t.pat, ['franjas', 'costados', 'banda', 'mitades', 'damero', 'lunares', 'trama', 'zigzag', 'liso']), c: [...pick(t.colors, r)] as [number, number, number], shoe: any('shoe', t.shoe, ['combi', 'blancas', 'negras', 'dos']), head: some('head', t.head, 0.88, ['cintillo', 'gorro', 'jockey', 'reves']), back: some('back', t.back, 0.62, ['nada']), trail: any('trail', t.trail, ['polvo']), name: '', ...keep }; if (!keep.name) k.name = title(t, r); return { ...k, theme: t.id };
}
