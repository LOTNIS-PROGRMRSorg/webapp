// Runs after `vite build`. Chat apps read a page's tags without running JavaScript, so each main section gets its
// own copy of index.html with its own title and description (the picture stays the Lotnis one from index.html).
// vercel.json sends /events, /services… to these files; single events, spaces and services go to api/share.js.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { applyPreview } from '../api/share.js';
import { PLACEHOLDER, SITE } from './site-url.mjs';

const SECTIONS = {
  search: ['Search everything', 'Spaces, events, experiences and local services across Ghana, in one search.'],
  explore: [
    'Spaces to rent in Ghana',
    'Rooms, homes, offices, shops and venues from verified hosts, by the night, week, month or year.',
  ],
  events: [
    'Events in Ghana',
    'Concerts, parties, workshops, festivals and awards nights. Pay by mobile money or card and get your tickets straight away.',
  ],
  experiences: ['Things to do in Ghana', 'Tours, classes, live shows and local experts, all in one place.'],
  services: [
    'Hire a local pro',
    'Photographers, plumbers, cleaners, DJs and more near you. Agree a price and pay safely through Lotnis.',
  ],
  map: ['Explore the map', 'Spaces, events and services near you on one map.'],
  food: ['Food on Lotnis', 'Local food is coming to Lotnis.'],
  'how-it-works': [
    'How Lotnis works',
    'Renting a space, buying tickets, hiring someone local, and how payments and refunds work.',
  ],
};

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const shell = readFileSync(join(dist, 'index.html'), 'utf8');
mkdirSync(join(dist, '_previews'), { recursive: true });
for (const [path, [title, description]] of Object.entries(SECTIONS)) {
  const html = applyPreview(shell, { title: `${title} | Lotnis`, description, url: `${SITE}/${path}` });
  writeFileSync(join(dist, '_previews', `${path}.html`), html);
}

const robots = join(dist, 'robots.txt');
writeFileSync(robots, readFileSync(robots, 'utf8').replaceAll(PLACEHOLDER, SITE));
console.log(`[previews] ${Object.keys(SECTIONS).length} section pages for ${SITE}`);
