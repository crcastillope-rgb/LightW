// Fotos del modelo 3D para revisar poses sin teléfono.
//   node tools/fotos.js                 → test/out/hoja_0.4.png con los 66 ejercicios (fase 0.4)
//   node tools/fotos.js 0,0.4           → una hoja por fase
//   node tools/fotos.js 0.4 squat bench → la hoja de esos ejercicios y una foto grande de cada uno
// La fase va de 0 a 1 (0 = inicio del movimiento).
const fs = require('fs'), path = require('path');
const { serve, launch } = require('../test/util');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'test', 'out');

(async () => {
  const [phs = '0.4', ...ids] = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(ROOT), b = await launch();
  const p = await b.newPage({ viewport: { width: 520, height: 620 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(srv.url + 'tools/hoja.html');
  await p.waitForFunction(() => window.T && T.ready(), null, { timeout: 60000 });
  const fail = await p.evaluate(() => T.fail());
  if (fail) throw new Error('el 3D no cargó: ' + fail);
  const list = ids.length ? ids : await p.evaluate(() => T.ids());
  const save = (name, buf) => { const f = path.join(OUT, name); fs.writeFileSync(f, buf); console.log('lista', path.relative(ROOT, f)); };
  for (const ph of phs.split(',')) {
    const png = await p.evaluate(([l, n]) => T.grid(l, n), [list, +ph]);
    save('hoja_' + ph + '.png', Buffer.from(png.split(',')[1], 'base64'));
    for (const id of ids) {
      await p.evaluate(([id, n]) => { T.set(id); T.draw(n); T.draw(n); }, [id, +ph]);
      save(id + '_' + ph + '.png', await (await p.$('.stage')).screenshot());
    }
  }
  if (errs.length) console.log('Errores:\n' + errs.join('\n'));
  await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
