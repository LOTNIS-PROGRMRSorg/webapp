import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EventCard } from '@/components/cards';
import { ActiveFilters, CardSkeletons, FilterChoice, ListSearch } from '@/components/listing';
import { Modal, ModalCloseButton } from '@/components/modals';
import { Rail } from '@/components/rail';
import { PillTabs } from '@/components/tabs';
import { eventApi, EventCard as EventCardData } from '@/lib/api/events';
import { Seo, SITE_URL } from '@/lib/seo/seo';
import { groupEventsByCity, listByPriority } from '../eventPhase';
import { errText } from './eventShared';

const WHEN = [
  { key: '', label: 'Any time' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
];

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const [events, setEvents] = useState<EventCardData[] | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [cities, setCities] = useState<Array<{ city: string; count: number }>>([]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const query = params.get('query') || '';
  const [text, setText] = useState(query);
  const category = params.get('category') || '',
    city = params.get('city') || '',
    when = params.get('when') || '',
    free = params.get('free') === 'true';

  useEffect(() => setText(query), [query]);
  useEffect(() => {
    eventApi
      .categories()
      .then(setCategories)
      .catch(() => {});
    eventApi
      .cities()
      .then(setCities)
      .catch(() => {});
  }, []);
  const range = useMemo(() => {
    const now = new Date();
    const day = 86_400_000;
    if (when === 'today') {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { from: now.toISOString(), to: end.toISOString() };
    }
    if (when === 'week') return { from: now.toISOString(), to: new Date(now.getTime() + 7 * day).toISOString() };
    if (when === 'month') return { from: now.toISOString(), to: new Date(now.getTime() + 31 * day).toISOString() };
    return {} as { from?: string; to?: string };
  }, [when]);
  useEffect(() => {
    let live = true;
    setEvents(null);
    // Upcoming first, then happening now, then past. A "today / this week" filter only makes sense for what is ahead.
    listByPriority(
      {
        query: query || undefined,
        category: category || undefined,
        city: city || undefined,
        free: free ? 'true' : undefined,
        ...range,
      },
      { upcoming: 36, ongoing: 12, past: 12 },
      when ? ['past'] : [],
    )
      .then((data) => {
        if (!live) return;
        setEvents(data);
        setError('');
      })
      .catch((e) => {
        if (!live) return;
        setError(errText(e, 'Unable to load events'));
        setEvents([]);
      });
    return () => {
      live = false;
    };
  }, [query, category, city, free, range, when, attempt]);

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch))
      if (value) next.set(key, value);
      else next.delete(key);
    setParams(next, { replace: true });
  };
  const clear = () => {
    setText('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const title = [category, city && `in ${city}`].filter(Boolean).join(' ') || 'Events and tickets in Ghana';
  const heading = city ? `${category || 'Events'} in ${city}` : category || 'Events in Ghana';
  const chips = [
    ...(query ? [{ label: `“${query}”`, clear: () => set({ query: '' }) }] : []),
    ...(city ? [{ label: city, clear: () => set({ city: '' }) }] : []),
    ...(when ? [{ label: WHEN.find((w) => w.key === when)?.label ?? when, clear: () => set({ when: '' }) }] : []),
    ...(free ? [{ label: 'Free entry', clear: () => set({ free: '' }) }] : []),
  ];
  const narrowed = Boolean(chips.length || category);
  const count = events?.length ?? 0;

  return (
    <div className="page list-page">
      <Seo
        title={`${title} — buy tickets`}
        description="Find concerts, parties, workshops, festivals and awards nights across Ghana. Buy tickets with mobile money or card — no account needed — and get them instantly by email."
        path={`/events${params.toString() ? `?${params}` : ''}`}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Events in Ghana',
            url: `${SITE_URL}/events`,
          },
        ]}
      />
      <h1>{heading}</h1>
      <ListSearch
        value={text}
        onChange={setText}
        onSubmit={(v) => set({ query: v })}
        placeholder="Event, artist or venue"
        label="Search events, artists or venues"
        onFilters={() => setFiltersOpen(true)}
        filterCount={[city, when, free].filter(Boolean).length}
      />
      {categories.length > 0 && (
        <PillTabs
          role="group"
          label="Browse events by category"
          className="list-tabs"
          value={category}
          onChange={(v) => set({ category: v })}
          tabs={[{ key: '', label: 'All events' }, ...categories.map((value) => ({ key: value, label: value }))]}
        />
      )}

      {error ? (
        <div className="list-empty" role="alert">
          <h2>We couldn’t load events</h2>
          <p>This is usually a brief connection problem.</p>
          <button type="button" className="button button-primary" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : !events ? (
        <section aria-label="Loading events" aria-busy="true" className="list-rails">
          <div className="ev-grid">
            <CardSkeletons />
          </div>
        </section>
      ) : !events.length ? (
        <div className="list-empty">
          <h2>{narrowed ? 'Nothing matches yet' : 'No events just yet'}</h2>
          <p>
            {narrowed
              ? 'Try another city, date or category.'
              : 'New events are added all the time. Check back soon, or list your own.'}
          </p>
          {narrowed && (
            <button type="button" className="button button-secondary" onClick={clear}>
              See all events
            </button>
          )}
        </div>
      ) : narrowed ? (
        <section aria-label="Events">
          <div className="list-bar">
            <strong aria-live="polite">
              {count} event{count === 1 ? '' : 's'}
            </strong>
          </div>
          <ActiveFilters items={chips} onClear={clear} />
          <div className="ev-grid">
            {events.map((ev) => (
              <EventCard key={ev.id} ev={ev} />
            ))}
          </div>
        </section>
      ) : (
        <div className="list-rails">
          {groupEventsByCity(events).map((row) => (
            <Rail
              key={row.key}
              title={row.title}
              to={row.city ? `/events?city=${encodeURIComponent(row.city)}` : undefined}
            >
              {row.events.map((ev) => (
                <EventCard key={ev.id} ev={ev} />
              ))}
            </Rail>
          ))}
        </div>
      )}

      <section className="list-host">
        <div>
          <h2>Putting something on?</h2>
          <p>Sell tickets, run awards voting and scan guests in at the gate. You’re paid after the event.</p>
        </div>
        <Link className="button button-secondary" to="/host/events">
          Host an event
        </Link>
      </section>

      {filtersOpen && (
        <Modal
          title="Filters"
          variant="drawer"
          onClose={() => setFiltersOpen(false)}
          footer={
            <>
              <button
                type="button"
                className="button button-quiet"
                onClick={() => set({ city: '', when: '', free: '' })}
              >
                Clear all
              </button>
              <ModalCloseButton onClose={() => setFiltersOpen(false)} className="button button-primary">
                {!events ? 'Searching…' : count ? `Show ${count} event${count === 1 ? '' : 's'}` : 'No events match'}
              </ModalCloseButton>
            </>
          }
        >
          <FilterChoice title="When" options={WHEN} value={when} onChange={(v) => set({ when: v })} />
          <FilterChoice
            title="Price"
            options={[
              { key: '', label: 'Any price' },
              { key: 'true', label: 'Free entry' },
            ]}
            value={free ? 'true' : ''}
            onChange={(v) => set({ free: v })}
          />
          <FilterChoice
            title="City"
            options={[{ key: '', label: 'All cities' }, ...cities.map((c) => ({ key: c.city, label: c.city }))]}
            value={city}
            onChange={(v) => set({ city: v })}
          />
        </Modal>
      )}
    </div>
  );
}
