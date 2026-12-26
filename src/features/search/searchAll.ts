// One question asked of every line at once. Each source answers for itself, so one that is down hides nothing else.
import { listByPriority } from '@/features/events/eventPhase';
import { api } from '@/lib/api';
import type { EventCard } from '@/lib/api/events';
import { marketApi, type ServiceCard } from '@/lib/api/market';
import { EXPERIENCE_THEMES, type Experience, isExperienceEvent, loadTheme, mix } from '@/lib/experiences';
import type { Property } from '@/types';

const LIMIT = 12;
const EXPERIENCE_SERVICES = new Set(EXPERIENCE_THEMES.flatMap((t) => t.services));

export type SearchResults = {
  spaces: Property[];
  events: EventCard[];
  experiences: Experience[];
  services: ServiceCard[];
  /** The theme the words name, if they do: "comedy", "classes". */
  theme?: string;
  /** Lines that could not be reached. */
  failed: string[];
};

/** "comedy" or "wellness classes" name a theme; "comedy in Kumasi" is a search like any other. */
export function themeFor(text: string) {
  const words = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  if (!words.length || words.length !== text.trim().split(/\s+/).length) return undefined;
  return EXPERIENCE_THEMES.find((t) => {
    const label = t.label.toLowerCase().split(' ');
    return words.every((w) => label.some((l) => l === w || l === `${w}s` || l === `${w}es`));
  });
}

export async function searchAll(text: string): Promise<SearchResults> {
  const theme = themeFor(text);
  const [spaces, events, services, themed] = await Promise.allSettled([
    api.searchProperties(new URLSearchParams({ query: text, limit: String(LIMIT) })),
    listByPriority({ query: text }, { upcoming: LIMIT, ongoing: 6, past: 0 }, ['past']),
    marketApi.search({ q: text, sort: 'top', page: 1, limit: LIMIT }),
    theme ? loadTheme(theme, { limit: LIMIT }) : Promise.resolve([]),
  ]);
  const foundEvents = events.status === 'fulfilled' ? events.value : [];
  const foundServices = services.status === 'fulfilled' ? services.value.data : [];
  const isExperienceService = (s: ServiceCard) => EXPERIENCE_SERVICES.has(s.category?.slug ?? '');

  // Tours, classes and shows sit under Experiences only, so nothing appears on the page twice.
  const experiences = [
    ...(themed.status === 'fulfilled' ? themed.value : []),
    ...mix(foundEvents.filter(isExperienceEvent), foundServices.filter(isExperienceService)),
  ];
  const seen = new Set<string>();
  return {
    spaces: spaces.status === 'fulfilled' ? spaces.value.data : [],
    events: foundEvents.filter((ev) => !isExperienceEvent(ev)),
    experiences: experiences.filter((x) => !seen.has(x.id) && seen.add(x.id)),
    services: foundServices.filter((s) => !isExperienceService(s)),
    theme: theme?.key,
    failed: [
      spaces.status === 'rejected' && 'spaces',
      events.status === 'rejected' && 'events',
      services.status === 'rejected' && 'services',
    ].filter((x): x is string => Boolean(x)),
  };
}
