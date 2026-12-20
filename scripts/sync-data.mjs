import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'data');
const destination = join(root, 'public', 'data');
await mkdir(destination, { recursive: true });
const names = (await readdir(source)).filter(name => name.endsWith('.json')).sort();
const versions = Object.fromEntries(await Promise.all(names.map(async name => {
  const bytes = await readFile(join(source, name));
  await writeFile(join(destination, name), bytes);
  return [name, createHash('sha256').update(bytes).digest('hex')];
})));
await writeFile(join(destination, 'versions.json'), JSON.stringify(versions));
console.log('Copied ' + names.length + ' up-to-date league data files and version index to public/data.');
