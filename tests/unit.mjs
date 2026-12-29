// Empaqueta y corre las pruebas de cálculos y guardado.
import { build } from 'esbuild'; import { spawnSync } from 'node:child_process'; import { mkdirSync, copyFileSync } from 'node:fs';
mkdirSync('tests/.tmp', { recursive: true }); copyFileSync('tests/datos-ejemplo.csv', 'tests/.tmp/datos-ejemplo.csv'); const T = ['core', 'data', 'motiva', 'movilidad', 'agua', 'fisica', 'juegos', 'descanso', 'dedos', 'ruta', 'hora'];
await build({ entryPoints: T.map(t => `tests/${t}.test.ts`), bundle: true, platform: 'node', format: 'esm', outdir: 'tests/.tmp', outExtension: { '.js': '.mjs' }, logLevel: 'error' });
process.exit(spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...T.map(t => `tests/.tmp/${t}.test.mjs`)], { stdio: 'inherit', env: { ...process.env, TZ: 'America/Santiago' } }).status ?? 1);
