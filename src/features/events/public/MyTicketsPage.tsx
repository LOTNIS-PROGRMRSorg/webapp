import { useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RowCard, RowList, Thumb } from '@/components/cards';
import { EmptyState, PageHeader } from '@/components/ui';
import { cedis, fmtDate, fmtDateTime, TicketStatusPill } from '@/features/events/eventUi';
import { eventApi } from '@/lib/api/events';
import { Seo } from '@/lib/seo/seo';
import { errText } from './eventShared';

// ── My tickets (signed in) ────────────────────────────────────────────────────

type Mine = Awaited<ReturnType<typeof eventApi.mine>>;

function TicketRow({ t }: { t: Mine['tickets'][number] }) {
  return (
    <RowCard
      to={`/tickets/${t.code}`}
      thumb={<Thumb fallback={<Ticket size={20} strokeWidth={1.5} />} />}
      title={t.event?.title || 'Event'}
      subtitle={t.event && `${fmtDateTime(t.event.starts_at)}, ${t.event.venue_name}`}
      meta={t.type}
      status={t.status !== 'valid' && <TicketStatusPill status={t.status} />}
    />
  );
}

export function MyTicketsPage() {
  const [data, setData] = useState<Mine | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    eventApi
      .mine()
      .then(setData)
      .catch((e) => setError(errText(e, 'Unable to load your tickets')));
  }, []);
  const upcoming = (data?.tickets ?? []).filter((t) => t.event && new Date(t.event.ends_at) > new Date());
  const past = (data?.tickets ?? []).filter((t) => !t.event || new Date(t.event.ends_at) <= new Date());
  return (
    <div className="page">
      <Seo title="My tickets" description="Your event tickets and vote receipts." noindex />
      <PageHeader title="My tickets">
        <Link className="button button-secondary" to="/events">
          Find events
        </Link>
      </PageHeader>
      {error ? (
        <div className="error-state">{error}</div>
      ) : !data ? (
        <div className="skeleton-hero" aria-busy="true" />
      ) : (
        <>
          <section className="list-section">
            <h2>Upcoming</h2>
            {upcoming.length ? (
              <RowList>
                {upcoming.map((t) => (
                  <TicketRow key={t.id} t={t} />
                ))}
              </RowList>
            ) : (
              <EmptyState>
                Nothing coming up. Tickets you buy, or that are sent to your account email, show here.
              </EmptyState>
            )}
          </section>
          {past.length > 0 && (
            <section className="list-section">
              <h2>Past</h2>
              <RowList>
                {past.map((t) => (
                  <TicketRow key={t.id} t={t} />
                ))}
              </RowList>
            </section>
          )}
          {data.orders.length > 0 && (
            <section className="list-section">
              <h2>Receipts</h2>
              <RowList>
                {data.orders.map((o) => (
                  <RowCard
                    key={o.id}
                    to={`/orders/${o.id}?token=${o.access_token}`}
                    title={o.event?.title || 'Event'}
                    subtitle={`${o.kind === 'vote' ? 'Votes' : 'Tickets'}, ${fmtDate(o.created_at)}`}
                    figure={cedis(o.total, o.currency)}
                  />
                ))}
              </RowList>
            </section>
          )}
        </>
      )}
    </div>
  );
}
