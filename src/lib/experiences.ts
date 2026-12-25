// Experiences are things to do, drawn from two kinds of real listing: events with a date and a ticket, and services
// a guest can ask for at a time that suits them. A theme says which event and service categories belong to it.
import { listByPriority } from '@/features/events/eventPhase';
import type { EventCard } from '@/lib/api/events';
import { marketApi, type ServiceCard } from '@/lib/api/market';

export type ExperienceTheme = { key: string; label: string; events: string[]; services: string[] };
export type Experience = { kind: 'event'; id: string; ev: EventCard } | { kind: 'service'; id: string; s: ServiceCard };

export const EXPERIENCE_THEMES: ExperienceTheme[] = [
  { key: 'culture', label: 'Tours and culture', events: ['Arts & exhibition'], services: ['tour-guide'] },
  { key: 'classes', label: 'Classes', events: ['Workshop & class'], services: ['music-lessons', 'language-lessons'] },
  { key: 'food', label: 'Food and drink', events: ['Food & drink'], services: [] },
  { key: 'wellness', label: 'Wellness', events: ['Sports & fitness'], services: ['massage', 'fitness'] },
  { key: 'stage', label: 'Comedy and theatre', events: ['Comedy & theatre'], services: [] },
  { key: 'festivals', label: 'Festivals', events: ['Festival'], services: [] },
];

const EVENT_CATEGORIES = new Set(EXPERIENCE_THEMES.flatMap((t) => t.events));
export const isExperienceEvent = (ev: EventCard) => EVENT_CATEGORIES.has(ev.category);

/** Dated things and by-request things take turns, so neither buries the other. */
export function mix(events: EventCard[], services: ServiceCard[]): Experience[] {
  const out: Experience[] = [];
  for (let i = 0; i < Math.max(events.length, services.length); i++) {
    if (events[i]) out.push({ kind: 'event', id: `event:${events[i].id}`, ev: events[i] });
    if (services[i]) out.push({ kind: 'service', id: `service:${services[i].id}`, s: services[i] });
  }
  const seen = new Set<string>();
  return out.filter((item) => !seen.has(item.id) && seen.add(item.id));
}

export async function experienceServices(slugs: string[], limit: number, city = ''): Promise<ServiceCard[]> {
  const lists = await Promise.all(
    slugs.map((category) => marketApi.search({ category, q: city || undefined, sort: 'top', page: 1, limit })),
  );
  return lists.flatMap((l) => l.data);
}

/** Everything in one theme. One source failing still shows the other; only a total failure is an error. */
export async function loadTheme(theme: ExperienceTheme, { limit = 12, city = '' } = {}): Promise<Experience[]> {
  const [events, services] = await Promise.allSettled([
    Promise.all(
      theme.events.map((category) =>
        listByPriority({ category, city: city || undefined }, { upcoming: limit, ongoing: 6, past: 0 }, ['past']),
      ),
    ).then((lists) => lists.flat()),
    experienceServices(theme.services, limit, city),
  ]);
  const failed = [events, theme.services.length ? services : events].every((r) => r.status === 'rejected');
  if (failed) throw new Error('Unable to load experiences');
  return mix(events.status === 'fulfilled' ? events.value : [], services.status === 'fulfilled' ? services.value : []);
}
