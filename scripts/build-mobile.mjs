import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist-mobile');
const worker = 'mobile/sw.js';
const appFiles = [
  'icons.css', 'style.css', 'market.js', 'shift.js', 'ui.js', 'game.js',
  'assets/products.webp', 'assets/extras.webp',
  ...(await readdir(join(root, 'assets/fonts'))).sort().map(file => 'assets/fonts/' + file),
  ...(await readdir(join(root, 'mobile'))).sort().map(file => 'mobile/' + file)
];

const hash = createHash('sha256');
const sources = await Promise.all(appFiles.map(async file => {
  const contents = await readFile(join(root, file));
  return { file, contents };
}));
for (const { file, contents } of sources) {
  hash.update(file + '\0').update(contents);
}
const revision = hash.digest('hex').slice(0, 20);

await rm(output, { recursive: true, force: true });
for (const { file, contents } of sources) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  const result = file === worker
    ? contents.toString().replace("const revision = 'development-v1';", "const revision = '" + revision + "';")
    : contents;
  await writeFile(target, result);
}

if (process.argv.includes('--netlify')) {
  await writeFile(join(output, '_redirects'), '/ /mobile/ 302\n');
  await writeFile(join(output, '_headers'), '/mobile/sw.js\n  Cache-Control: no-cache\n');
}

console.log('Mobile app built in dist-mobile. Revision ' + revision);
