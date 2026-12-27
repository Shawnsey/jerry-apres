// Builds the playable demo into dist/, with relative links so it runs from any folder.
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';

execSync('npx expo export --platform web --output-dir dist --clear', { stdio: 'inherit' });

renameSync('dist/_expo/static/js/web', 'dist/js');
rmSync('dist/_expo', { recursive: true });
rmSync('dist/metadata.json');
renameSync('dist/assets/node_modules', 'dist/assets/packages'); // some hosts drop node_modules

for (const file of ['dist/index.html', ...readdirSync('dist/js').map((name) => `dist/js/${name}`)]) {
  writeFileSync(file, readFileSync(file, 'utf8')
    .replaceAll('"/_expo/static/js/web/', '"js/')
    .replaceAll('"/assets/node_modules/', '"assets/packages/')
    // Inlined: a sandboxed page may not fetch a font, even its own.
    .replace(/"\/(assets\/[^"]+\.ttf)"/g, (_, font) => `"data:font/ttf;base64,${readFileSync(`dist/${font}`, 'base64')}"`)
    .replaceAll('"/assets/', '"assets/'));
}
