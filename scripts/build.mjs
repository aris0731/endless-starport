import { build } from 'esbuild';
import { mkdir, copyFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const www = join(root, 'www');

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });

await build({
  entryPoints: [join(root, 'src/game.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020', 'safari15'],
  outfile: join(www, 'app.js'),
  logLevel: 'info'
});

await copyFile(join(root, 'src/index.html'), join(www, 'index.html'));
await copyFile(join(root, 'src/style.css'), join(www, 'style.css'));
await copyFile(join(root, 'src/favicon-32.png'), join(www, 'favicon-32.png'));
await copyFile(join(root, 'src/apple-touch-icon-180.png'), join(www, 'apple-touch-icon-180.png'));
console.log('www 建置完成');
