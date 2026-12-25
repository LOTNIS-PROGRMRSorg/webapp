import { BadgeCheck, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Seo } from '@/lib/seo/seo';
import { hostsApi, type PublicHost } from '@/lib/api/hosts';
import { PropertyCard, EventCard, ServiceCard } from '@/components/cards';
import { Avatar } from '@/components/ui/Photo';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui';
import { ReportDialog } from '@/components/modals';
import { track } from '@/lib/track';
import type { Property } from '@/types';

/** Who is behind a listing or an event: verified status, track record, what else they offer. */
export function PublicHostPage() {
  const { id = '' } = useParams();
  const [host, setHost] = useState<PublicHost | null>(null);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  useEffect(() => {
    hostsApi
      .profile(id)
      .then(setHost)
      .catch((e) => setError(e.message));
  }, [id]);
  if (error)
    return (
      <div className="page">
        <ErrorState>{error}</ErrorState>
      </div>
    );
  if (!host)
    return (
      <div className="page">
        <LoadingState />
      </div>
    );
  const since = new Date(host.since).getFullYear();
  return (
    <div className="page host-public">
      <Seo
        title={`${host.name} — host on Lotnis`}
        description={`${host.name} hosts ${host.stats.listings} space${host.stats.listings === 1 ? '' : 's'} and ${host.stats.upcoming_events} upcoming event${host.stats.upcoming_events === 1 ? '' : 's'} on Lotnis.`}
        path={`/hosts/${host.id}`}
      />
      <header className="host-public-head">
        <Avatar name={host.name} size="lg" />
        <div>
          <h1>{host.name}</h1>
          <p>
            {host.verified && (
              <span>
                <BadgeCheck size={16} aria-hidden="true" /> Verified
              </span>
            )}
            {host.stats.rating ? (
              <span>
                <Star size={14} fill="currentColor" aria-hidden="true" /> {host.stats.rating}
              </span>
            ) : null}
            {host.city && <span>{[host.city, host.region].filter(Boolean).join(', ')}</span>}
            <span>On Lotnis since {since}</span>
            {host.stats.past_events > 0 && (
              <span>
                {host.stats.past_events} event{host.stats.past_events === 1 ? '' : 's'} hosted
              </span>
            )}
          </p>
        </div>
      </header>
      {!host.listings.length && !host.events.length && !host.services?.length && (
        <EmptyState>Nothing listed right now. Check back soon.</EmptyState>
      )}
      {host.listings.length > 0 && (
        <section>
          <h2>Spaces</h2>
          <div className="svc-grid">
            {host.listings.map((l) => (
              <PropertyCard
                key={l.id}
                property={
                  {
                    ...l,
                    property_images: l.image ? [{ public_url: l.image, sort_order: 0 }] : [],
                  } as unknown as Property
                }
              />
            ))}
          </div>
        </section>
      )}
      {host.services && host.services.length > 0 && (
        <section>
          <h2>Services</h2>
          <div className="svc-grid">
            {host.services.map((v) => (
              <ServiceCard key={v.id} s={v} />
            ))}
          </div>
        </section>
      )}
      {host.events.length > 0 && (
        <section>
          <h2>Upcoming events</h2>
          <div className="ev-grid">
            {host.events.map((e) => (
              <EventCard key={e.id} ev={e} />
            ))}
          </div>
        </section>
      )}
      <p>
        <button
          type="button"
          className="button button-quiet"
          onClick={() => {
            track('property', host.listings[0]?.id, 'click_host');
            setReporting(true);
          }}
        >
          Report this host
        </button>
      </p>
      {reporting && (
        <ReportDialog
          kind="host"
          target={{ host_id: host.id }}
          title={`Report ${host.name}`}
          onClose={() => setReporting(false)}
          audienceNote="Only Lotnis can see this report."
        />
      )}
    </div>
  );
}
