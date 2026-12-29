// Runs after `vite build`. Chat apps and search engines read a page before (or without) running JavaScript, so each
// main page gets its own copy of index.html with its own title, description, heading and links. vercel.json sends
// /events, /services… to these files; single events, spaces and services, cities and trades go to api/share.js.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { applyPreview, hidden } from '../api/share.js';
import { SECTIONS } from '../src/lib/seo/pages.js';
import { PLACEHOLDER, SITE } from './site-url.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
if (!shell.includes('<!--page--><!--/page-->')) throw new Error('index.html has lost its <!--page--> marker');
mkdirSync(join(dist, '_previews'), { recursive: true });
for (const [path, page] of Object.entries(SECTIONS)) {
  const html = applyPreview(shell, {
    title: page.title.includes('Lotnis') ? page.title : `${page.title} | Lotnis`,
    description: page.description,
    url: `${SITE}${path}`,
    noindex: page.noindex,
    body: { h1: page.h1, text: page.description },
  });
  writeFileSync(path === '/' ? join(dist, 'index.html') : join(dist, '_previews', `${path.slice(1)}.html`), html);
}
// Account, payment and host pages: they work as before, and are never a search result.
writeFileSync(join(dist, '_previews', 'app.html'), hidden(shell));

const robots = join(dist, 'robots.txt');
writeFileSync(robots, readFileSync(robots, 'utf8').replaceAll(PLACEHOLDER, SITE));
console.log(`[previews] ${Object.keys(SECTIONS).length} pages for ${SITE}`);
