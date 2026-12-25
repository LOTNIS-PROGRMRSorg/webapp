import { eventApi, type EventCard } from '@/lib/api/events';

export type EventPhase = 'upcoming' | 'ongoing' | 'past';

export const PHASE_LABEL: Record<EventPhase, string> = {
  upcoming: 'Upcoming',
  ongoing: 'Happening now',
  past: 'Past',
};

export function eventPhase(ev: Pick<EventCard, 'starts_at' | 'ends_at'>, now = Date.now()): EventPhase {
  if (new Date(ev.starts_at).getTime() > now) return 'upcoming';
  return new Date(ev.ends_at).getTime() > now ? 'ongoing' : 'past';
}

/** Upcoming events first, then ongoing, then past (newest first). A failed phase is skipped, not fatal. */
export async function listByPriority(
  params: Record<string, string | number | undefined> = {},
  sizes: Record<EventPhase, number> = { upcoming: 24, ongoing: 12, past: 12 },
  skip: EventPhase[] = [],
) {
  const phases = (['upcoming', 'ongoing', 'past'] as EventPhase[]).filter((p) => !skip.includes(p));
  const results = await Promise.all(
    phases.map((phase) => eventApi.list({ ...params, phase, limit: sizes[phase] }).catch(() => null)),
  );
  if (results.every((r) => r === null)) throw new Error('Unable to load events');
  // An event can start or end between the three requests, so keep the first copy of each.
  const seen = new Set<string>();
  return results.flatMap((r) => r?.data ?? []).filter((ev) => !seen.has(ev.id) && seen.add(ev.id));
}

/** Cities with enough events get their own row; the rest share one row so nothing sits alone. */
export function groupEventsByCity(events: EventCard[], minPerCity = 4, maxRows = 4) {
  const byCity = new Map<string, EventCard[]>();
  for (const ev of events) byCity.set(ev.city, [...(byCity.get(ev.city) ?? []), ev]);
  const big = [...byCity.entries()]
    .filter(([, list]) => list.length >= minPerCity)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, maxRows);
  const used = new Set(big.map(([city]) => city));
  const rest = events.filter((ev) => !used.has(ev.city));
  const rows = big.map(([city, list]) => ({ key: city, title: `Events in ${city}`, city, events: list }));
  if (rest.length) {
    rows.push({
      key: '__more',
      title: rows.length ? 'More events across Ghana' : 'Coming up',
      city: '',
      events: rest,
    });
  }
  return rows;
}
