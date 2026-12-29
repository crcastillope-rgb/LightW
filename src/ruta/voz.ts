/** La voz del teléfono: dice cada kilómetro para no tener que mirar la pantalla. */
import { apkSay, has } from '../ui/apk';

let v: SpeechSynthesisVoice | null | undefined;
const pick = () => { const l = speechSynthesis.getVoices().filter(x => /^es/i.test(x.lang)), rank = (x: SpeechSynthesisVoice) => { const g = x.lang.replace('_', '-').toLowerCase(), i = ['es-cl', 'es-419', 'es-us', 'es-mx', 'es-ar'].indexOf(g); return (i < 0 ? 9 : i) + (x.localService ? 0 : 0.5); }; return l.sort((a, b) => rank(a) - rank(b))[0] || null; };
export const canSay = () => has('TextToSpeech') || 'speechSynthesis' in globalThis;
/** Los navegadores exigen un toque antes de dejar hablar: la primera frase sale con el botón «Empezar». */
export function say(text: string) { if (apkSay(text) || !canSay()) return; try { v ??= pick(); const u = new SpeechSynthesisUtterance(text); u.lang = v?.lang || 'es-CL'; if (v) u.voice = v; u.rate = 1.02; speechSynthesis.speak(u); } catch { /* sin voz */ } }
export const quiet = () => { try { speechSynthesis.cancel(); } catch { /* sin voz */ } };
const n = (x: number, one: string, many: string) => `${x === 1 ? one : `${x} ${many}`}`;
/** 340 → «5 minutos 40» */
export function sayTime(s: number): string { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), q = s % 60; return [h ? n(h, 'una hora', 'horas') : '', m ? n(m, 'un minuto', 'minutos') : '', !h && q ? (m ? String(q) : n(q, 'un segundo', 'segundos')) : ''].filter(Boolean).join(h ? ' y ' : ' ') || 'cero'; }
/** «80 kg × 8» → «80 kilos, 8 repeticiones», para que la voz lo lea bien. */
export const spoken = (t: string) => t.replace(/ kg\b/g, ' kilos').replace(/ lb\b/g, ' libras').replace(/ × (\d+)/g, (_, n) => `, ${n} ${n === '1' ? 'repetición' : 'repeticiones'}`).replace(/ reps\b/g, ' repeticiones').replace(/ s\b/g, ' segundos').replace(/ min\b/g, ' minutos').replace(/ km\b/g, ' kilómetros').replace(/^\+/, 'más ');
