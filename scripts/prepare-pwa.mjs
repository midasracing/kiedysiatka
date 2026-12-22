import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const dist = resolve(import.meta.dirname, '..', 'dist');
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
const workerPath = resolve(dist, 'sw.js');
const worker = await readFile(workerPath, 'utf8');
const assets = [...new Set([...html.matchAll(/(?:src|href)="[^"]*?\/(assets\/[^"]+)"/g)].map(match => './' + match[1]))];
if (!assets.some(asset => asset.endsWith('.js'))) throw new Error('Production entry bundle missing');
const shell = ['./index.html', './manifest.webmanifest', './app-icon.svg', './arena-minimal.webp', './kiedy-siatka-180.png', './kiedy-siatka-192.png', './kiedy-siatka-512.png', './kiedy-siatka-logo.svg?v=5', ...assets];
const hash = createHash('sha256').update(worker).update(html);
for (const path of shell.slice(1)) hash.update(await readFile(resolve(dist, path.split('?')[0])));
const version = hash.digest('hex').slice(0, 16);
const built = worker.replace("'kiedy-siatka-shell-dev'", "'kiedy-siatka-shell-" + version + "'")
  .replace("['./manifest.webmanifest']; // replaced by prepare-pwa.mjs", JSON.stringify(shell) + ';');
if (built === worker || built.includes('kiedy-siatka-shell-dev')) throw new Error('Service worker preparation failed');
await writeFile(workerPath, built);
console.log('PWA shell version:', version, 'assets:', shell.length);
