// The site's public address, used for shared links, link previews, canonical tags and the sitemap.
// On Vercel it follows the project's main domain, so connecting lotnis.com switches everything over on the next deploy.
const fromVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = (
  process.env.VITE_SITE_URL ||
  (fromVercel ? `https://${fromVercel}` : '') ||
  'https://webapp-nine-lac-40.vercel.app'
).replace(/\/$/, '');

/** What index.html and robots.txt are written with; replaced by SITE when building. */
export const PLACEHOLDER = 'https://lotnis.com';
