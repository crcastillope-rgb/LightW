// Ayudas para las pruebas: un servidor local de la carpeta del repo y un Chrome sin pantalla.
const http = require('http'), fs = require('fs'), path = require('path');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.css': 'text/css', '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml', '.bin': 'application/octet-stream',
};

function serve(root) {
  root = path.resolve(root);
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (u.endsWith('/')) u += 'index.html';
      const f = path.join(root, path.normalize(u));
      if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
      fs.readFile(f, (e, d) => {
        if (e) { r.writeHead(404); return r.end('no existe'); }
        r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        r.end(d);
      });
    });
    s.listen(0, '127.0.0.1', () => res({ url: 'http://127.0.0.1:' + s.address().port + '/', close: () => s.close() }));
  });
}

function launch() {
  let pw;
  try { pw = require('playwright'); } catch (e) { throw new Error('Falta Playwright. Corre primero: npm install'); }
  // En Claude Code (nube) viene Chrome en CHROME_PATH; si no hay, Playwright usa el suyo (npx playwright install chromium)
  const exe = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && fs.existsSync(p));
  return pw.chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking'] });
}

module.exports = { serve, launch };
