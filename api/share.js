// Link previews for shareable event and space (stay) pages.
//
// WhatsApp, Facebook, X, Telegram and Google read a page's Open Graph tags from the raw HTML —
// they don't run JavaScript — so the single-page app's own tags never reach them. vercel.json routes
// /events/:slug, /events/:slug/vote/:category, /events/:slug/vote/:category/:contestant, /stays/:id, /services/:id,
// /hosts/:id, /rent/:type(/:city), /in/:city and /hire/:category here, and any address nothing else answers. This function loads the normal app shell (index.html), swaps in tags for that exact page (the contestant's
// picture, "Vote for {name} as {category}", the price of a vote…) and returns it. Browsers then boot the
// app as usual. If the API is slow or down the plain shell is returned, so pages never break. Something that no longer
// exists, or never did, answers 404 (still with the app, which says so), so search engines drop it.

import { hirePage, isSample, MAIN_LINKS, nameOf, rentLinks, slugOf, spacePage } from '../src/lib/seo/pages.js';
import { eventShare, propertyShare, serviceShare } from '../src/lib/shareCopy.js';

const API = (process.env.API_URL || process.env.VITE_API_URL || '').replace(/\/$/, '');
const SITE = 'https://lotnis.com';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const money = (currency, n) =>
  `${currency === 'GHS' || !currency ? 'GH₵' : `${currency} `}${Number(n).toLocaleString('en-GH', { maximumFractionDigits: 2, minimumFractionDigits: Number(n) % 1 ? 2 : 0 })}`;
const clip = (s, n) => {
  const t = String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
};

/**
 * Chat apps skip pictures that are too heavy (WhatsApp at around 600 KB) and uploads can be 10 MB, so ours are served
 * at preview size through Vercel's image service. The address must match `images` in vercel.json.
 */
const previewImage = (site, url) =>
  /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//.test(url || '')
    ? `${site}/_vercel/image?url=${encodeURIComponent(url)}&w=1200&q=75`
    : url;

const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Replace (or add) <meta {attr}="{key}" content="…">. */
function setMeta(html, attr, key, value) {
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
  const re = new RegExp(`<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i');
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`);
}
const dropMeta = (html, attr, key) =>
  html.replace(new RegExp(`\\s*<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i'), '');

/**
 * The page in plain HTML, below the loading mark, until the app takes over: its heading, a line about it, what is on it
 * and the way to everything else. It says what the page itself says, so it is never different for a search engine.
 */
export function pageBody({ h1, text, items = [], links = [] }) {
  const list = (rows) => `<ul>${rows.map((l) => `<li><a href="${esc(l.to)}">${esc(l.label)}</a></li>`).join('')}</ul>`;
  const seen = new Set(items.map((i) => i.to));
  return [
    '<main class="first-html">',
    `<h1>${esc(h1)}</h1>`,
    text ? `<p>${esc(text)}</p>` : '',
    items.length ? list(items) : '',
    `<nav aria-label="Lotnis">${list([{ to: '/', label: 'Lotnis' }, ...links, ...MAIN_LINKS].filter((l) => !seen.has(l.to) && seen.add(l.to)))}</nav>`,
    '</main>',
  ].join('');
}
const withBody = (html, body) =>
  html.replace(/<!--page-->[\s\S]*?<!--\/page-->/, () => `<!--page-->${body}<!--/page-->`);
const setRobots = (html, value) => setMeta(html, 'name', 'robots', value);

/** For pages that are nobody's search result: private ones, and ones that do not exist. */
export function hidden(html) {
  return setRobots(withBody(html, ''), 'noindex,follow').replace(/\s*<link\s+rel="canonical"[^>]*>/i, '');
}

export function applyPreview(html, p) {
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(p.title)}</title>`);
  out = withBody(out, p.body ? pageBody(p.body) : '');
  if (p.noindex) out = setRobots(out, 'noindex,follow');
  out = setMeta(out, 'name', 'description', p.description);
  out = out.replace(/<link\s+rel="canonical"[^>]*>/i, () => `<link rel="canonical" href="${esc(p.url)}" />`);
  out = setMeta(out, 'property', 'og:type', 'website');
  out = setMeta(out, 'property', 'og:title', p.title);
  out = setMeta(out, 'property', 'og:description', p.description);
  out = setMeta(out, 'property', 'og:url', p.url);
  if (p.image) {
    out = setMeta(out, 'property', 'og:image', p.image);
    out = setMeta(out, 'property', 'og:image:alt', p.imageAlt || p.title);
    // The default image's size no longer applies to this picture.
    out = dropMeta(out, 'property', 'og:image:width');
    out = dropMeta(out, 'property', 'og:image:height');
    out = dropMeta(out, 'property', 'og:image:type');
    out = setMeta(out, 'name', 'twitter:image', p.image);
  }
  out = setMeta(out, 'name', 'twitter:card', 'summary_large_image');
  out = setMeta(out, 'name', 'twitter:title', p.title);
  out = setMeta(out, 'name', 'twitter:description', p.description);
  return out;
}

async function get(path) {
  const res = await fetch(`${API}${path}`, {
    signal: AbortSignal.timeout(6000),
    headers: { accept: 'application/json' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status}`);
  const body = await res.json();
  return body?.success ? body.data : body; // some routes answer with the bare data
}

const SPACES = '/explore/search?page=1&limit=100';
const spaceItem = (p) => ({ to: `/stays/${p.id}`, label: `${p.name}, ${p.city || 'Ghana'}` });

/** /rent/:type, /in/:city and /rent/:type/:city, with the listings on them. */
async function spacesPreview(type, city, fetchData) {
  // A neighbourhood shows its city's listings, so it points at that city's page.
  const { locations } = await fetchData('/catalog/options');
  const slug = slugOf(city);
  const known =
    city &&
    (locations.cities.find((c) => c.slug === slug) ||
      locations.cities.find((c) => c.aliases.some((a) => slugOf(a) === slug)));
  const name = city ? known?.name || nameOf(slug) : undefined;
  const query = [type && `subType=${encodeURIComponent(type)}`, name && `city=${encodeURIComponent(name)}`]
    .filter(Boolean)
    .join('&');
  const [found, all] = await Promise.all([fetchData(`${SPACES}&${query}`), fetchData(SPACES)]);
  const page = spacePage({ type, city: name });
  return {
    title: `${clip(page.title, 90)} | Lotnis`,
    description: clip(page.description, 160),
    url: `${SITE}${page.path}`,
    noindex: !found.total,
    body: {
      h1: page.h1,
      text: page.intro,
      items: found.data.slice(0, 24).map(spaceItem),
      links: rentLinks(all.data).filter((l) => (type ? l.type === type : l.city === slugOf(name))),
    },
  };
}

/** "GH₵500 / month", or "From GH₵300 / month" when only rooms are priced. */
function stayPrice(p) {
  const per = (v) => ({ hour: 'hour', day: 'night', week: 'week', month: 'month', year: 'year' })[v || 'day'] || v;
  if (p.price != null) return `${money(p.currency, p.price)} / ${per(p.pricing_period)}`;
  const rooms = (p.rooms || []).filter((r) => !r.deleted_at);
  if (!rooms.length) return '';
  const r = rooms.reduce((a, b) => (b.price_per_period < a.price_per_period ? b : a));
  return `From ${money(r.currency || p.currency, r.price_per_period)} / ${per(r.pricing_period || p.pricing_period)}`;
}

/** Build the preview for a request, or null when there is no such page. Throws if the API cannot answer. */
export async function previewFor(
  { slug, cat, nominee, stay, service, host, type, city, category },
  origin,
  fetchData = get,
) {
  const site = SITE;
  if (type || city) return spacesPreview(type, city, fetchData);
  if (category) {
    const known = (await fetchData('/services/categories')).find((c) => c.slug === category);
    if (!known) return null;
    const found = await fetchData(`/services?category=${encodeURIComponent(category)}&sort=top&page=1&limit=24`);
    const page = hirePage({ slug: category, name: known.name });
    return {
      title: `${page.title} | Lotnis`,
      description: clip(page.description, 160),
      url: `${site}${page.path}`,
      noindex: !found.total,
      body: {
        h1: page.h1,
        text: page.description,
        items: found.data.map((v) => ({ to: `/services/${v.id}`, label: `${v.title}, ${v.city || 'Ghana'}` })),
      },
    };
  }
  if (host) {
    const h = await fetchData(`/hosts/${encodeURIComponent(host)}`);
    if (!h) return null;
    const offers = [
      h.stats?.listings ? count(h.stats.listings, 'space') : '',
      h.stats?.upcoming_events ? count(h.stats.upcoming_events, 'upcoming event') : '',
      h.stats?.services ? count(h.stats.services, 'service') : '',
    ].filter(Boolean);
    return {
      title: `${h.name} on Lotnis`,
      description:
        [offers.join(', '), h.verified ? 'Verified host' : '', h.city].filter(Boolean).join('. ') || 'Host on Lotnis',
      url: `${site}/hosts/${encodeURIComponent(host)}`,
      body: { h1: h.name, text: [offers.join(', '), h.city].filter(Boolean).join('. ') },
    };
  }
  if (service) {
    const sv = await fetchData(`/services/${encodeURIComponent(service)}`);
    if (!sv) return null;
    const url = `${site}/services/${service}`;
    const copy = serviceShare(sv, url);
    return {
      title: copy.title,
      description: clip(copy.description, 200),
      image: previewImage(origin, sv.photos?.[0]),
      imageAlt: sv.title,
      url,
      noindex: isSample(sv.id),
      body: {
        h1: sv.title,
        text: sv.description || sv.summary,
        links: sv.category ? [{ to: `/hire/${sv.category.slug}`, label: hirePage(sv.category).title }] : [],
      },
    };
  }
  if (stay) {
    const p = await fetchData(`/property/${encodeURIComponent(stay)}`);
    if (!p) return null;
    const url = `${site}/stays/${stay}`;
    const copy = propertyShare(p, stayPrice(p), url);
    const images = [...(p.property_images || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    return {
      title: copy.title,
      description: clip(copy.description, 200),
      image: previewImage(origin, images[0]?.public_url),
      imageAlt: `${p.name} in ${p.city || 'Ghana'}`,
      url,
      noindex: isSample(p.id),
      body: {
        h1: p.name,
        text: [stayPrice(p), p.description || p.tagline].filter(Boolean).join('. '),
        links: rentLinks([p]),
      },
    };
  }
  if (!slug) return null;
  if (cat) {
    const page = await fetchData(
      `/events/${encodeURIComponent(slug)}/vote/${encodeURIComponent(cat)}${nominee ? `/${encodeURIComponent(nominee)}` : ''}`,
    );
    if (!page) return null;
    const { event, category } = page;
    const price = money(event.currency, category.price_per_vote);
    if (nominee && page.nominee) {
      const n = page.nominee;
      return {
        title: `Vote for ${n.name} as ${category.name}, ${event.title}`,
        description: `Vote for ${n.name} as ${category.name} at ${event.title}. A vote costs ${price}.`,
        image: previewImage(origin, n.photo_url || event.cover_image_url),
        imageAlt: `${n.name}, ${category.name}`,
        url: `${site}/events/${slug}/vote/${cat}/${nominee}`,
      };
    }
    return {
      title: `Vote for ${category.name}, ${event.title}`,
      description: `Vote for your favourite in ${category.name} at ${event.title}. A vote costs ${price}. ${category.nominee_count} contestant${category.nominee_count === 1 ? '' : 's'}.`,
      image: previewImage(origin, event.cover_image_url),
      imageAlt: event.title,
      url: `${site}/events/${slug}/vote/${cat}`,
    };
  }
  const ev = await fetchData(`/events/${encodeURIComponent(slug)}`);
  if (!ev) return null;
  const copy = eventShare(ev);
  return {
    title: copy.title,
    description: clip(copy.description, 200),
    image: previewImage(origin, ev.cover_image_url),
    imageAlt: ev.title,
    url: `${site}/events/${ev.slug || slug}`,
    body: { h1: ev.title, text: [copy.description, ev.summary || ev.description].filter(Boolean).join(' ') },
  };
}

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `https://${host}`;
  const q = req.query || {};
  let shell;
  try {
    const r = await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`shell ${r.status}`);
    shell = await r.text();
  } catch (err) {
    res.status(502).send('Lotnis is temporarily unavailable. Please try again.');
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const preview = 'missing' in q ? null : await previewFor(q, origin);
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=900');
    res
      .status(preview ? 200 : 404)
      .send(
        preview
          ? applyPreview(shell, preview)
          : hidden(shell).replace(/<title>[\s\S]*?<\/title>/i, '<title>Page not found | Lotnis</title>'),
      );
  } catch {
    // The API is asleep or down: the app still opens and tries for itself. The shell's own address and text are the
    // home page's, so they are left out rather than claimed for this page, and nothing is kept.
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(withBody(shell, '').replace(/\s*<link\s+rel="canonical"[^>]*>/i, ''));
  }
}
