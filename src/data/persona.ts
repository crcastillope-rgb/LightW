/** Tu personaje, tus premios y tu semana: lo que se calcula desde los entrenos y lo poco que se guarda. */
import { computed } from '@preact/signals';
import { cardOf, earned, missionsOf, newPersona, offer, pendingOf, pointsOf, weekRaw, type League, type Persona } from '../core/motiva';
import { CLASSIC, cleanSkin, encode, sameSkin, type Skin } from '../core/skins';
import { ex, index, live, patchProfile, profile } from './store';

const FRESH = (): Persona => newPersona(index.peek());
/** Quien nunca abrió el vestidor igual tiene personaje; se guarda recién cuando cambia algo. */
let ghostP: Persona | null = null;
export const persona = computed<Persona>(() => profile.value.me || (ghostP ||= FRESH()));
export const skin = computed<Skin>(() => persona.value.skin);
export const patchMe = (p: Partial<Persona>) => patchProfile({ me: { ...persona.peek(), ...p } });
/** Se llama al abrir la app: desde ahí empiezan a contar los premios. */
export function startPersona() { if (!profile.peek().me) patchProfile({ me: FRESH() }); }
export const total = computed(() => earned(index.value, ex, profile.value.goal, persona.value)), pending = computed(() => pendingOf(total.value, persona.value));
export const choices = computed(() => (pending.value > 0 ? offer(persona.value.own, Math.floor(persona.value.since / 1000) % 1e6) : []));
export function claim(key: string) { if (choices.peek().includes(key)) patchMe({ own: [...persona.peek().own, key] }); }
export function putSkin(s: Skin) { const k = cleanSkin(s); if (k) patchMe({ skin: k }); }
/** Guarda una skin en el clóset (la más nueva primero). Devuelve falso si ya estaba. */
export function keepSkin(x: Skin): boolean { const s = cleanSkin(x)!, p = persona.peek(), old = p.closet.some(k => sameSkin(k, s)); patchMe({ closet: [s, ...p.closet.filter(k => !sameSkin(k, s))].slice(0, 24) }); return !old; }
export const dropSkin = (s: Skin) => patchMe({ closet: persona.peek().closet.filter(k => encode(k) !== encode(s)) });
export const isClassic = (s: Skin) => sameSkin(s, CLASSIC);

/** La semana en curso, con el entreno abierto incluido en los descansos. */
export const week = computed(() => { const g = profile.value.goal, now = Date.now(), rests = live.value?.rests, raw = weekRaw(index.value, now, rests), missions = missionsOf(index.value, ex, g, now, rests); return { raw, missions, points: pointsOf(raw, g, missions) }; });
export const league = computed<League>(() => profile.value.league || { id: '', name: '', friends: [] });
export const patchLeague = (l: League) => patchProfile({ league: l });
export const myCard = () => cardOf(index.peek(), ex, profile.peek().goal, profile.peek().games.best, persona.peek().skin, Date.now(), live.peek()?.rests);
