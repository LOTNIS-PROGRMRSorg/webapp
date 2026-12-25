import { ArrowRight, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { eventPhase } from '@/features/events/eventPhase';
import type { EventCard } from '@/lib/api/events';
import { cedisShort, fmtDate, fmtTime } from '@/lib/dates';

const priceOf = (ev: EventCard) =>
  ev.sold_out
    ? 'Sold out'
    : ev.from_price == null
      ? 'Tickets'
      : ev.from_price === 0
        ? 'Free'
        : `From ${cedisShort(ev.from_price, ev.currency)}`;

/** What's on: one event given the room a poster deserves, then the next few as a simple diary. */
export function EventsFeature({ events, loading }: { events: EventCard[]; loading: boolean }) {
  const seen = new Set<string>();
  const ahead = events.filter((ev) => eventPhase(ev) !== 'past' && !seen.has(ev.id) && seen.add(ev.id));
  if (!loading && !ahead.length) return null;
  const [lead, ...rest] = ahead;
  return (
    <section className="home-band">
      <div className="home-wrap whatson reveal" aria-labelledby="whatson-title" aria-busy={loading}>
        <header className="home-head">
          <h2 id="whatson-title">What’s on</h2>
          <Link className="rail-all" to="/events">
            All events <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>
        {lead ? (
          <>
            <Link className="whatson-lead" to={`/events/${lead.slug}`}>
              <span className="whatson-photo">
                {lead.cover_image_url ? (
                  <img src={lead.cover_image_url} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="card-ph">
                    <Ticket size={32} strokeWidth={1.4} />
                  </span>
                )}
              </span>
              <div className="whatson-lead-text">
                <span>
                  {fmtDate(lead.starts_at, { weekday: 'long', day: 'numeric', month: 'long' })},{' '}
                  {fmtTime(lead.starts_at)}
                </span>
                <h3>{lead.title}</h3>
                <span>
                  {lead.venue_name}, {lead.city}
                </span>
                <b>{priceOf(lead)}</b>
              </div>
            </Link>
            {rest.length > 0 && (
              <ol className="whatson-list">
                {rest.slice(0, 5).map((ev) => (
                  <li key={ev.id}>
                    <Link to={`/events/${ev.slug}`}>
                      <time dateTime={ev.starts_at}>
                        <b>{fmtDate(ev.starts_at, { day: 'numeric' })}</b>
                        {fmtDate(ev.starts_at, { month: 'short' })}
                      </time>
                      <div>
                        <h3>{ev.title}</h3>
                        <small>
                          {ev.venue_name}, {ev.city}
                        </small>
                      </div>
                      <em>{priceOf(ev)}</em>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <div className="card-skel whatson-skel" aria-hidden="true">
            <i />
          </div>
        )}
      </div>
    </section>
  );
}
