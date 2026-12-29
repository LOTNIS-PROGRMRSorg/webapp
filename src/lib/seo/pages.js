// The title, heading and description of every public page that is not a single listing. Plain JS, because three
// places must say exactly the same thing: the page itself (<Seo>), the HTML sent before any JavaScript runs
// (scripts/section-previews.mjs and api/share.js), and the sitemap.
import { CITY_COPY, SPACE_COPY, cityBySlug, spaceBySlug } from './content.js';

export const slugOf = (name) =>
  String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const nameOf = (slug) =>
  String(slug ?? '')
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Listings put there as examples while Lotnis fills up. Their star ratings are not from real guests. */
export const isSample = (id) => String(id).startsWith('5eed');

export const SECTIONS = {
  '/': {
    title: 'Lotnis: spaces, events, experiences and services in Ghana',
    h1: 'All of Ghana, in one place.',
    description:
      'Spaces to rent, events to go to, experiences to try and people to hire, all across Ghana. Verified hosts, the full price up front, and payment by mobile money or card.',
  },
  '/explore': {
    title: 'Spaces to rent in Ghana',
    h1: 'Find your next space in Ghana',
    description:
      'Rent apartments, houses, rooms, offices, shops and venues across Ghana from verified hosts, by the night, week, month or year.',
  },
  '/events': {
    title: 'Events and tickets in Ghana',
    h1: 'Events in Ghana',
    description:
      'Find concerts, parties, workshops, festivals and awards nights across Ghana. Pay by mobile money or card and get your tickets by email.',
  },
  '/experiences': {
    title: 'Things to do in Ghana',
    h1: 'Experiences',
    description:
      'Tours, classes, live shows and local experts across Ghana, all in one place. Pay by mobile money or card.',
  },
  '/services': {
    title: 'Hire local professionals in Ghana',
    h1: 'Find someone good for the job',
    description:
      'Photographers, plumbers, cleaners, DJs and more near you. Request a time, agree a price and pay safely through Lotnis.',
  },
  '/map': {
    title: 'Map of spaces, events and services',
    h1: 'Explore the map',
    description: 'See spaces to rent, events and local services near you in Ghana on one map.',
  },
  '/search': {
    title: 'Search everything',
    h1: 'Search everything',
    description: 'Spaces, events, experiences and local services across Ghana, in one search.',
  },
  '/how-it-works': {
    title: 'How Lotnis works',
    h1: 'How Lotnis works',
    description:
      'How to rent a space, buy event tickets or hire someone local on Lotnis, how payments and refunds work, and how hosts get paid.',
  },
  // Not open yet, so it stays out of search until there is something to find.
  '/food': {
    title: 'Food on Lotnis',
    h1: 'Food on Lotnis',
    description: 'Local food is coming to Lotnis.',
    noindex: true,
  },
  '/terms': {
    title: 'Terms of Use',
    h1: 'Terms of Use',
    description:
      'How Lotnis works for guests: booking, paying, changing plans, and keeping things fair with your host.',
  },
  '/privacy': {
    title: 'Privacy Policy',
    h1: 'Privacy Policy',
    description: 'What information Lotnis collects, why, who can see it, and the choices you have.',
  },
  '/refund-policy': {
    title: 'Cancellation and refund policy',
    h1: 'Cancellation & Refund Policy',
    description: 'What you get back if you cancel, leave early or the host cancels, and how the money is worked out.',
  },
  '/ticket-terms': {
    title: 'Terms for tickets, events and voting',
    h1: 'Terms for Tickets, Events & Voting',
    description:
      'What you pay for tickets and votes, how entry works, and what happens if an event is cancelled or postponed.',
  },
  '/host-agreement': {
    title: 'Host agreement',
    h1: 'Host Agreement',
    description:
      'What Lotnis expects from hosts and what hosts can expect: verification, listings, bookings and payouts.',
  },
  '/service-terms': {
    title: 'Service agreement',
    h1: 'Service Agreement',
    description: 'The rules for hiring a local professional on Lotnis, and for offering your skills.',
  },
};

/** /rent/:type, /in/:city and /rent/:type/:city. */
export function spacePage({ type, city }) {
  const space = type
    ? (spaceBySlug(type) ?? { slug: type, plural: `${nameOf(type).toLowerCase()} spaces`, label: nameOf(type) })
    : undefined;
  const place = city ? (cityBySlug(slugOf(city)) ?? { slug: slugOf(city), name: city }) : undefined;
  if (space && place) {
    const h1 = `${cap(space.plural)} for rent in ${place.name}`;
    return {
      h1,
      title: h1,
      description: `Find ${space.plural} for rent in ${place.name}, Ghana. Verified hosts, the full price up front and clear refund rules.`,
      intro: `Browse ${space.plural} for rent in ${place.name}. Verified hosts, the full price up front and fair, clear refund rules.`,
      path: `/rent/${space.slug}/${place.slug}`,
    };
  }
  if (space) {
    const h1 = space.h1 ?? `${cap(space.plural)} for rent in Ghana`;
    const intro = space.intro ?? `Browse ${space.plural} for rent across Ghana from verified hosts.`;
    return { h1, title: h1, description: intro, intro, path: `/rent/${space.slug}` };
  }
  if (place) {
    const h1 = place.h1 ?? `Places to rent in ${place.name}`;
    const intro =
      place.intro ??
      `Rooms, homes, offices and other spaces to rent in ${place.name}, from verified hosts with clear prices and fair refund rules.`;
    return { h1, title: h1, description: intro, intro, path: `/in/${place.slug}` };
  }
  return { ...SECTIONS['/explore'], intro: SECTIONS['/explore'].description, path: '/explore' };
}

/** /hire/:category. `name` is the category's own name, such as "Photography". */
export function hirePage({ slug, name }) {
  const label = name || nameOf(slug);
  return {
    h1: `${label} in Ghana`,
    title: `${label} services in Ghana`,
    description: `Find ${/^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1)} services near you in Ghana. See prices up front, agree a time and pay safely through Lotnis.`,
    path: `/hire/${slug}`,
  };
}

/** Pages worth linking to for the listings there really are: a type in a city needs at least one. */
export function rentLinks(listings) {
  const known = new Map(SPACE_COPY.map((s) => [s.slug, s]));
  const typeOf = (t) => (t === 'hostel' ? 'hotel' : t === 'shared-house' ? 'house' : t);
  const counts = new Map();
  for (const p of listings) {
    const type = typeOf(p.sub_type);
    if (!known.has(type) || !p.city) continue;
    const key = `/rent/${type}/${slugOf(p.city)}`;
    const row = counts.get(key) ?? {
      to: key,
      type,
      city: slugOf(p.city),
      label: `${cap(known.get(type).plural)} for rent in ${p.city}`,
      count: 0,
    };
    row.count += 1;
    counts.set(key, row);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** The links every page carries in its first HTML, so search engines can find their way round. */
export const MAIN_LINKS = [
  { to: '/explore', label: 'Spaces to rent' },
  { to: '/events', label: 'Events and tickets' },
  { to: '/experiences', label: 'Things to do' },
  { to: '/services', label: 'Hire local professionals' },
  ...SPACE_COPY.map((s) => ({ to: `/rent/${s.slug}`, label: `${cap(s.plural)} for rent` })),
  ...CITY_COPY.map((c) => ({ to: `/in/${c.slug}`, label: `Places to rent in ${c.name}` })),
  { to: '/how-it-works', label: 'How Lotnis works' },
  { to: '/refund-policy', label: 'Refunds and cancellations' },
];
