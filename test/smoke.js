// Prueba rápida de LightW. Uso: python3 build.py && npm test
// Abre la app de la raíz en tamaño teléfono, importa entrenos inventados, recarga y revisa
// las fichas de ejercicios (3D o 2D, video y músculos). Termina con código 1 si algo falla.
const fs = require('fs'), path = require('path');
const { serve, launch } = require('./util');
const ROOT = path.join(__dirname, '..');
const VER = (fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8').match(/VER\s*=\s*'([^']+)'/) || [])[1];

(async () => {
  const srv = await serve(ROOT), b = await launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', timezoneId: 'America/Santiago', locale: 'es-CL' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); // sin internet: la app debe funcionar igual
  const p = await ctx.newPage(), errs = [], ok = [], bad = [];
  p.on('pageerror', e => errs.push('error en la página: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push('consola: ' + m.text()); });
  const check = (cond, msg) => (cond ? ok : bad).push(msg);
  const nWo = () => p.evaluate(() => { try { return Object.keys(JSON.parse(localStorage.getItem('mis-rutinas.v1.s')).wo).length } catch (e) { return -1 } });

  await p.goto(srv.url); await p.waitForTimeout(1200);
  check(await p.evaluate(() => window.APPV) === VER, 'la app dice versión ' + VER);

  // importar entrenos de ejemplo (formato de Hevy)
  await p.click('[data-act=settings]'); await p.waitForTimeout(300);
  await p.setInputFiles('input[data-ch=impFile]', path.join(__dirname, 'datos-ejemplo.csv')); await p.waitForTimeout(1200);
  const n = await nWo(); check(n === 3, 'importa los 3 entrenos de ejemplo (hay ' + n + ')');
  if (await p.locator('.dlg .btn').count()) { await p.click('.dlg .btn'); await p.waitForTimeout(300); }
  await p.reload(); await p.waitForTimeout(1200);
  check(await nWo() === n, 'los entrenos siguen ahí después de recargar');

  // fichas de ejercicios
  await p.click('[data-t=ex]'); await p.waitForTimeout(500);
  for (const id of ['squat', 'bench', 'latpull', 'plank']) {
    await p.locator('.exr[data-ex="' + id + '"]').first().click();
    const is3d = await p.waitForSelector('.sheet:not(.out) .p3.on', { timeout: 30000 }).then(() => true).catch(() => false);
    const s = await p.evaluate(() => { const s = document.querySelector('.sheet:not(.out)'); return { vid: s?.querySelector('a.vid')?.href || '', roles: !!s?.querySelector('.roles'), svg: !!s?.querySelector('.player svg') } });
    check(is3d || s.svg, id + ': se ve el ejercicio (' + (is3d ? '3D' : '2D') + ')');
    check(/youtube\.com\/results/.test(s.vid), id + ': botón de video');
    check(s.roles, id + ': músculos por rol');
    await p.click('.sheet:not(.out) [data-act=close]'); await p.waitForTimeout(500);
  }
  for (let i = 0; i < 4; i++) { await p.locator('.exr[data-ex="deadlift"]').first().click(); await p.waitForTimeout(700); await p.click('.sheet:not(.out) [data-act=close]'); await p.waitForTimeout(400); }
  check(await p.evaluate(() => document.querySelectorAll('canvas').length) === 0, 'no quedan visores 3D abiertos al cerrar fichas');
  check(errs.length === 0, 'sin errores en la consola' + (errs.length ? ':\n     ' + errs.join('\n     ') : ''));

  for (const m of ok) console.log('  ✓ ' + m);
  for (const m of bad) console.log('  ✗ ' + m);
  console.log(bad.length ? '\nFalló ' + bad.length + ' de ' + (ok.length + bad.length) + '.' : '\nTodo bien (' + ok.length + ' revisiones).');
  await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
