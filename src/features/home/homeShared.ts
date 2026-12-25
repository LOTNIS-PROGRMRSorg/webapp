import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { type EventCard } from '@/lib/api/events';
import type { ServiceCard } from '@/lib/api/market';
import { experienceServices, isExperienceEvent, mix } from '@/lib/experiences';
import { eventPhase, listByPriority } from '@/features/events/eventPhase';
import type { Property } from '@/types';

export const IMAGES = '/images/landing';

export type Period = 'day' | 'week' | 'month' | 'year';
export const PERIODS: { value: Period; label: string }[] = [
  { value: 'day', label: 'Nightly' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
];

export const SPACE_TYPES = [
  { slug: 'apartment', label: 'Apartment' },
  { slug: 'house', label: 'House' },
  { slug: 'villa', label: 'Villa' },
  { slug: 'room', label: 'Room' },
  { slug: 'hotel', label: 'Hotel / hostel' },
  { slug: 'office', label: 'Office' },
  { slug: 'shop', label: 'Shop' },
  { slug: 'garage', label: 'Garage' },
  { slug: 'warehouse', label: 'Warehouse' },
  { slug: 'venue', label: 'Venue' },
];

export type StaySource = 'featured' | 'newest';

/** The next few events on sale. Quietly empty if events aren't available yet, so the page never breaks. */
export function useHomeEvents() {
  const [state, setState] = useState<{ events: EventCard[]; loading: boolean }>({ events: [], loading: true });
  useEffect(() => {
    let live = true;
    listByPriority({}, { upcoming: 12, ongoing: 6, past: 6 })
      .then((data) => live && setState({ events: data, loading: false }))
      .catch(() => live && setState({ events: [], loading: false }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** Experiences for the home page: dated ones from the events already loaded, plus a few people to go with. */
export function useHomeExperiences(events: EventCard[], ready: boolean) {
  const [services, setServices] = useState<ServiceCard[] | null>(null);
  useEffect(() => {
    let live = true;
    experienceServices(['tour-guide', 'music-lessons', 'massage'], 6)
      .then((list) => live && setServices(list))
      .catch(() => live && setServices([]));
    return () => {
      live = false;
    };
  }, []);
  const loading = !ready || !services;
  const open = events.filter((ev) => isExperienceEvent(ev) && eventPhase(ev) !== 'past');
  const items = loading ? [] : mix(open, services).slice(0, 12);
  return { items, loading };
}

/** Featured stays, falling back to the newest approved stays when nothing is featured yet. */
export function useHomeStays() {
  const [state, setState] = useState<{ stays: Property[]; source: StaySource; loading: boolean }>({
    stays: [],
    source: 'featured',
    loading: true,
  });
  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<{ stays: Property[]; source: StaySource }> => {
      const featured = await api.getFeaturedProperties(30).catch(() => [] as Property[]);
      if (featured.length) return { stays: featured, source: 'featured' };
      const newest = await api
        .searchProperties(new URLSearchParams({ page: '1', limit: '40', sortBy: 'created_at', sortOrder: 'desc' }))
        .catch(() => null);
      return { stays: newest?.data || [], source: 'newest' };
    };
    load().then((result) => {
      if (!cancelled) setState({ ...result, loading: false });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
