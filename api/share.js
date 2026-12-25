// Link previews for shareable event and space (stay) pages.
//
// WhatsApp, Facebook, X, Telegram and Google read a page's Open Graph tags from the raw HTML —
// they don't run JavaScript — so the single-page app's own tags never reach them. vercel.json routes
// /events/:slug, /events/:slug/vote/:category, /events/:slug/vote/:category/:contestant, /stays/:id, /services/:id,
// /hosts/:id, /rent/:type and /in/:city here. This function loads the normal app shell (index.html), swaps in tags for that exact page (the contestant's
// picture, "Vote for {name} as {category}", the price of a vote…) and returns it. Browsers then boot the
// app as usual. If the API is slow or down the untouched shell is returned, so pages never break.

import { eventShare, propertyShare, serviceShare } from '../src/lib/shareCopy.js';

const API = (process.env.API_URL || process.env.VITE_API_URL || '').replace(/\/$/, '');
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || '').replace(/\/$/, '');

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

const words = (slug) =>
  String(slug)
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Replace (or add) <meta {attr}="{key}" content="…">. */
function setMeta(html, attr, key, value) {
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
  const re = new RegExp(`<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i');
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}
const dropMeta = (html, attr, key) =>
  html.replace(new RegExp(`\\s*<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i'), '');

export function applyPreview(html, p) {
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(p.title)}</title>`);
  out = setMeta(out, 'name', 'description', p.description);
  out = out.replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${esc(p.url)}" />`);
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
  if (!res.ok) return null;
  const body = await res.json();
  if (body?.success) return body.data;
  return body?.id ? body : null; // /property/:id answers with the bare listing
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

/** Build the preview for a request, or null to serve the app shell unchanged. */
export async function previewFor({ slug, cat, nominee, stay, service, host, type, city }, origin, fetchData = get) {
  const site = SITE || origin;
  if (city) {
    return {
      title: `Spaces to rent in ${clip(words(city), 60)} | Lotnis`,
      description: `Rooms, homes, offices and venues in ${clip(words(city), 60)} from verified hosts, with the full price up front.`,
      url: `${site}/in/${encodeURIComponent(city)}`,
    };
  }
  if (type) {
    const kind = clip(words(type), 40);
    return {
      title: `${kind}: spaces to rent in Ghana | Lotnis`,
      description: 'Rent by the night, week, month or year from verified hosts, with the full price up front.',
      url: `${site}/rent/${encodeURIComponent(type)}`,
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
      image: previewImage(site, sv.photos?.[0]),
      imageAlt: sv.title,
      url,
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
      image: previewImage(site, images[0]?.public_url),
      imageAlt: `${p.name} in ${p.city || 'Ghana'}`,
      url,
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
        image: previewImage(site, n.photo_url || event.cover_image_url),
        imageAlt: `${n.name}, ${category.name}`,
        url: `${site}/events/${slug}/vote/${cat}/${nominee}`,
      };
    }
    return {
      title: `Vote for ${category.name}, ${event.title}`,
      description: `Vote for your favourite in ${category.name} at ${event.title}. A vote costs ${price}. ${category.nominee_count} contestant${category.nominee_count === 1 ? '' : 's'}.`,
      image: previewImage(site, event.cover_image_url),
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
    image: previewImage(site, ev.cover_image_url),
    imageAlt: ev.title,
    url: `${site}/events/${slug}`,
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
  let html = shell;
  try {
    const preview = API ? await previewFor(q, origin) : null;
    if (preview) html = applyPreview(shell, preview);
  } catch {
    /* keep the plain shell */
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=900');
  res.status(200).send(html);
}
