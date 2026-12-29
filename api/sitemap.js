// /sitemap.xml, made from what is on Lotnis right now, so a new space, event or service is in it within the hour.
import { hirePage, isSample, rentLinks, SECTIONS, slugOf } from '../src/lib/seo/pages.js';
import { CITY_COPY, SPACE_COPY } from '../src/lib/seo/content.js';

const API = (process.env.API_URL || process.env.VITE_API_URL || '').replace(/\/$/, '');
const SITE = 'https://lotnis.com';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function get(path) {
  const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  const body = await res.json();
  return body?.success ? body.data : body;
}

/** Every page of a list. */
async function all(path, limit, fetchData) {
  const rows = [];
  for (let page = 1; page <= 50; page += 1) {
    const r = await fetchData(`${path}page=${page}&limit=${limit}`);
    rows.push(...r.data);
    if (!r.data.length || rows.length >= r.total) break;
  }
  return rows;
}

export async function sitemap(fetchData = get) {
  const [stays, services, events, categories] = await Promise.all([
    all('/explore/search?', 100, fetchData),
    all('/services?sort=new&', 60, fetchData),
    all('/events?', 48, fetchData),
    fetchData('/services/categories'),
  ]);
  const pages = new Map(); // address → pictures
  const add = (path, images = []) => pages.set(path, images.filter(Boolean));

  for (const [path, page] of Object.entries(SECTIONS)) if (!page.noindex) add(path);
  // A page for a type, a city or a trade is only worth finding once there is something on it.
  const links = rentLinks(stays);
  const cities = new Set(stays.map((p) => slugOf(p.city)));
  for (const s of SPACE_COPY) if (links.some((l) => l.type === s.slug)) add(`/rent/${s.slug}`);
  for (const c of [...CITY_COPY.map((c) => c.slug), ...cities]) if (c && cities.has(c)) add(`/in/${c}`);
  for (const l of links) add(l.to);
  for (const c of categories) if (services.some((s) => s.category?.slug === c.slug)) add(hirePage(c).path);
  // Example listings are not offered to people searching the web.
  for (const p of stays.filter((p) => !isSample(p.id)))
    add(
      `/stays/${p.id}`,
      [...(p.property_images ?? [])]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .slice(0, 8)
        .map((i) => i.public_url),
    );
  for (const s of services.filter((s) => !isSample(s.id))) add(`/services/${s.id}`, (s.photos ?? []).slice(0, 4));
  for (const e of events) add(`/events/${e.slug}`, [e.cover_image_url]);

  const rows = [...pages].map(
    ([path, images]) =>
      `  <url><loc>${esc(SITE + path)}</loc>${images.map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join('')}</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows.join('\n')}\n</urlset>\n`;
}

export default async function handler(_req, res) {
  try {
    const xml = await sitemap();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(xml);
  } catch (err) {
    // Search engines keep the last good copy and come back later.
    console.error('[sitemap]', err.message);
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).send('The sitemap is not available right now.');
  }
}
