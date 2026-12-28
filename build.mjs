import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

// A single, relocatable document also works under file:// (including WebGL textures).
const [bundle, template, style, ink, ofl, three, lucide, credits] = await Promise.all([
  build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: true,
    target: 'es2020', loader: { '.mp3':'dataurl', '.webp':'dataurl', '.glsl':'text' } }),
  readFile('src/page.html.in', 'utf8'), readFile('src/style.css', 'utf8'),
  readFile('assets/ink.woff2', 'base64'), readFile('assets/OFL.txt', 'utf8'),
  readFile('node_modules/three/LICENSE', 'utf8'), readFile('node_modules/lucide/LICENSE', 'utf8'),
  readFile('CREDITS.md', 'utf8')
]);
await writeFile('index.html', template.replace('/* STYLE */', () => style.replace('INK_URL', 'data:font/woff2;base64,' + ink))
  .replace('/* SHOW */', () => bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('/* NOTICES */', () => [credits, ofl, three, lucide].join('\n\n')));
await writeFile('harbour/index.html',await readFile('src/page.html','utf8'));
