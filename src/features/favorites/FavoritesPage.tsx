import { PillTabs } from '@/components/tabs';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard, ServiceCard } from '@/components/cards';
import { areaOf, SpaceCard } from '@/features/stays/explore/SpaceCard';
import '@/features/stays/explore/explore.css';
import { favoritesApi } from '@/lib/api/favorites';
import type { EventCard as EventCardData } from '@/lib/api/events';
import type { ServiceCard as ServiceCardData } from '@/lib/api/market';
import type { Property } from '@/types';
import { PageHeader } from '@/components/ui';
import { Seo } from '@/lib/seo/seo';
import { useFavorites } from './Favorites';

type Tab = 'all' | 'spaces' | 'events' | 'services';

/** Everything the person has saved, across the services Lotnis offers. */
export function FavoritesPage() {
  const { has, toggle } = useFavorites();
  const [data, setData] = useState<{
    events: EventCardData[];
    properties: Property[];
    services: ServiceCardData[];
  } | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('all');

  useEffect(() => {
    favoritesApi
      .items()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load your favourites'));
  }, []);

  // Un-saving a card on this page removes it straight away.
  const spaces = useMemo(() => (data?.properties ?? []).filter((p) => has('property', p.id)), [data, has]);
  const events = useMemo(() => (data?.events ?? []).filter((e) => has('event', e.id)), [data, has]);
  const services = useMemo(() => (data?.services ?? []).filter((s) => has('service', s.id)), [data, has]);
  const total = spaces.length + events.length + services.length;

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'spaces', label: 'Spaces' },
    { key: 'events', label: 'Events' },
    { key: 'services', label: 'Services' },
  ];
  const shown = { all: total, spaces: spaces.length, events: events.length, services: services.length }[tab];

  return (
    <div className="page">
      <Seo title="Favourites" description="The spaces, events and services you saved on Lotnis." noindex />
      <PageHeader title="Saved" />
      {total > 0 && <PillTabs label="Saved, by kind" value={tab} onChange={setTab} tabs={tabs} />}

      {error ? (
        <div className="error-state" role="alert">
          {error}
        </div>
      ) : !data ? (
        <div className="skeleton-hero" aria-busy="true" />
      ) : total === 0 ? (
        <div className="list-empty">
          <h2>Nothing saved yet</h2>
          <p>Tap the heart on any space, event or service to keep it here.</p>
          <div className="fav-empty-links">
            <Link className="button button-primary" to="/explore">
              Browse spaces
            </Link>
            <Link className="button button-secondary" to="/events">
              Browse events
            </Link>
            <Link className="button button-secondary" to="/services">
              Browse services
            </Link>
          </div>
        </div>
      ) : (
        <>
          {shown === 0 && (
            <div className="list-empty">
              <h2>No {tab} saved yet</h2>
              <p>Tap the heart on any {tab.slice(0, -1)} to keep it here.</p>
            </div>
          )}
          {(tab === 'all' || tab === 'spaces') && spaces.length > 0 && (
            <section className="fav-section" aria-label="Saved spaces">
              <h2>Spaces</h2>
              <div className="sp-grid">
                {spaces.map((p) => (
                  <SpaceCard
                    key={p.id}
                    property={p}
                    area={areaOf(p)}
                    saved
                    onToggleSave={() => toggle('property', p.id)}
                  />
                ))}
              </div>
            </section>
          )}
          {(tab === 'all' || tab === 'events') && events.length > 0 && (
            <section className="fav-section" aria-label="Saved events">
              <h2>Events</h2>
              <div className="ev-grid">
                {events.map((ev) => (
                  <EventCard key={ev.id} ev={ev} />
                ))}
              </div>
            </section>
          )}
          {(tab === 'all' || tab === 'services') && services.length > 0 && (
            <section className="fav-section" aria-label="Saved services">
              <h2>Services</h2>
              <div className="ev-grid">
                {services.map((s) => (
                  <ServiceCard key={s.id} s={s} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
