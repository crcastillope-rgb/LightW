/** Los cuadritos del mapa que cubren una zona, y cuánto pesan más o menos. */
/** o = calles, senderos y lugares; r = relieve; f = foto satelital; c = curvas de nivel, que se calculan en el teléfono. */
export type Kind = 'o' | 'r' | 'f' | 'c';
type Net = Exclude<Kind, 'c'>;
export interface Zone { id: string; name: string; /** oeste, sur, este, norte */ box: [number, number, number, number]; at: number; n: number; bytes: number; photo?: boolean; /** faltaron algunos cuadritos */ part?: boolean }
/** Detalle máximo que tiene cada fuente en Chile. */
export const MAXZ: Record<Net, number> = { o: 14, r: 12, f: 13 };
/** OpenFreeMap permite hasta 3.000 cuadritos y 50 MB por descarga, de a 4 a la vez y siempre pedida por una persona. Aquí se corta un poco antes. */
export const CAP = { tiles: 2600, bytes: 46e6 };
const X = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z), Y = (lat: number, z: number) => { const s = Math.sin((lat * Math.PI) / 180); return Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z); };
export function cover([w, s, e, n]: Zone['box'], photo = false): [Net, number, number, number][] { const l: [Net, number, number, number][] = []; for (const k of (photo ? ['r', 'o', 'f'] : ['r', 'o']) as Net[]) for (let z = k === 'o' ? 4 : 6; z <= MAXZ[k]; z++) for (let x = X(w, z); x <= X(e, z); x++) for (let y = Y(n, z); y <= Y(s, z); y++) l.push([k, z, x, y]); return l; }
/** Cuántos cuadritos y cuántos bytes, a ojo: en el campo pesan poco y en la ciudad bastante más. */
export function weigh(box: Zone['box'], photo = false): { streets: number; bytes: number } { const l = cover(box, photo), n = (k: Net) => l.filter(t => t[0] === k).length, o = n('o'); return { streets: o, bytes: o * 34e3 + n('r') * 170e3 + n('f') * 60e3 }; }
/** Zona alrededor de un camino, con `m` metros de margen. */
export function around(l: { lat: number; lon: number }[], m = 1500): Zone['box'] { const a = l.map(p => p.lat), o = l.map(p => p.lon), d = m / 111195, k = d / Math.cos((a[0] * Math.PI) / 180); return [Math.min(...o) - k, Math.min(...a) - d, Math.max(...o) + k, Math.max(...a) + d]; }
/** Lado de la zona en km: ancho y alto. */
export const sizeOf = ([w, s, e, n]: Zone['box']): [number, number] => [(e - w) * 111.195 * Math.cos((((s + n) / 2) * Math.PI) / 180), (n - s) * 111.195];
