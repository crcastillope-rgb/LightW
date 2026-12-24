// Que ningún ejercicio haga algo imposible: se revisa el maniquí de verdad, con su malla, contra fierros, cojines y piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EX } from '../src/engine/library';
import { keyPhase, phaseAt, timeline } from '../src/engine/pose';
import { RIGS, STILL } from '../src/engine/rigs';
import { lab } from './fisica';

/** Cuelgan o se sostienen solo de las manos, o pisan un escalón. */
const FIJA = new Set(['pullup', 'pullup_w', 'chinup', 'assisted_pullup', 'dead_hang', 'leg_raise', 'knee_raise', 'dips', 'calf', 'stair', 'run', 'walk', 'elliptical']);
const L = lab(await import(new URL('../../public/athlete.js', import.meta.url).href));
test('cada ejercicio tiene su movimiento armado', () => { for (const e of EX) assert.ok(RIGS[e.id], e.id); assert.equal(new Set(EX.map((e: any) => e.id)).size, EX.length); });
test('el ciclo cierra: el final calza con el principio', () => {
  const flat = (x: any): number[] => (typeof x === 'number' ? [x] : Array.isArray(x) ? x.flatMap(flat) : []);
  for (const e of EX) { const T = timeline(e.a); assert.ok(T.T > 0.5 && T.S.every(s => s.cue), e.id); assert.ok(keyPhase(e.a) >= 0 && keyPhase(e.a) <= 1); const a = RIGS[e.id].at(phaseAt(e.a, 0).u, STILL).P, b = RIGS[e.id].at(phaseAt(e.a, 0.99999).u, STILL).P; for (const k of ['p', 'r', 'c', 'fw', 'hw'] as const) flat(a[k]).forEach((v, i) => assert.ok(Math.abs(v - flat(b[k])[i]) < 0.12, `${e.id}: ${k} salta de ${flat(b[k])[i]} a ${v}`)); }
});
for (const e of EX) test(`física: ${e.id}`, () => {
  const r = L.audit(e.id, e.a, { fast: true }), rig = RIGS[e.id], skip = rig.skip || [], ok = (c: boolean, m: string) => assert.ok(c, `${e.id}: ${m}`), open = String(rig.hand).includes('open');
  // 10° entre dos cuadros en un ciclo de 3,6 s; en los más largos cada cuadro dura más
  ok(r.giro <= Math.max(10, timeline(e.a).T / 0.36), `algo se da vuelta de golpe: ${r.giroEn}, ${r.giro.toFixed(0)}° entre dos cuadros`);
  ok(r.corto <= 0.05, `no alcanza por ${r.corto.toFixed(1)} cm: ${r.cortoEn}`);
  ok(r.duro <= 0.8, `atraviesa un fierro ${r.duro.toFixed(1)} cm: ${r.duroEn}`);
  ok(r.blando <= 3.6, `se hunde ${r.blando.toFixed(1)} cm: ${r.blandoEn}`);
  ok(r.piso >= -1.5 && r.suela >= -0.8, `atraviesa el piso: cuerpo ${r.piso.toFixed(1)}, suela ${r.suela.toFixed(1)}`);
  if (!skip.includes('mano')) ok(r.mano <= 1.2, `la mano no toma nada: ${r.manoEn}`);
  if (!skip.includes('cuerpo')) ok(r.cuerpo <= 1.6, `el brazo entra al cuerpo ${r.cuerpo.toFixed(1)} cm: ${r.cuerpoEn}`);
  if (!skip.includes('quieto')) ok(r.mueve >= 4, 'no se mueve');
  if (rig.stand) ok(r.peso[0] >= -4 && r.peso[1] <= 14 && r.peso[2] <= 6, `se caería: el peso queda entre ${r.peso[0].toFixed(1)} y ${r.peso[1].toFixed(1)} cm del tobillo`);
  ok(r.piso < 1.2 || r.suela < 1.2 || Object.values(r.toca).some(x => x < 0.6) || FIJA.has(e.id), 'flota: no se apoya en nada');
  if (!skip.includes('pista')) ok(r.resbala <= 1, `un pie plantado resbala ${r.resbala.toFixed(1)} cm`);
  ok(r.ang.muneca <= (open ? 92 : 65) && r.ang.codo >= 28 && r.ang.rodilla >= 32, `articulación forzada: muñeca ${r.ang.muneca.toFixed(0)}°, codo ${r.ang.codo.toFixed(0)}°, rodilla ${r.ang.rodilla.toFixed(0)}°`);
});
