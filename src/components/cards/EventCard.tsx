import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventCard as EventCardData } from '@/lib/api/events';
import { cedisShort, fmtDate } from '@/lib/dates';
import { eventPhase } from '@/features/events/eventPhase';
import { FavoriteButton } from '@/features/favorites/Favorites';
import './cards.css';

/** The one thing about this event that would change someone's mind, if there is one. */
function tagOf(ev: EventCardData, phase: string): { text: string; warm?: boolean } | null {
  if (ev.status === 'cancelled') return { text: 'Cancelled', warm: true };
  if (ev.postponed) return { text: 'Postponed', warm: true };
  if (phase === 'ongoing') return { text: 'Happening now' };
  if (phase === 'past') return null;
  if (ev.voting_enabled && ev.status === 'published') return { text: 'Voting' };
  return null;
}

/** An event as a card: the poster, the day and city, how much. */
export function EventCard({ ev }: { ev: EventCardData }) {
  const phase = eventPhase(ev);
  const tag = tagOf(ev, phase);
  return (
    <article className={`card${phase === 'past' ? ' is-over' : ''}`}>
      <div className="card-media">
        {ev.cover_image_url ? (
          <img
            src={ev.cover_image_url}
            alt={`${ev.title}, ${ev.category} in ${ev.city}`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="card-ph">
            <Ticket size={32} strokeWidth={1.4} />
          </span>
        )}
      </div>
      {tag && <span className={`card-tag${tag.warm ? ' is-warm' : ''}`}>{tag.text}</span>}
      <div className="card-save">
        <FavoriteButton type="event" id={ev.id} label={ev.title} />
      </div>
      <div className="card-body">
        <h3>
          <Link className="card-link" to={`/events/${ev.slug}`}>
            {ev.title}
          </Link>
        </h3>
        <p>
          {fmtDate(ev.starts_at, { weekday: 'short', day: 'numeric', month: 'short' })} in {ev.city}
        </p>
        <p className="card-price">
          {phase === 'past' ? (
            'Ended'
          ) : ev.sold_out ? (
            'Sold out'
          ) : ev.sales_paused ? (
            'Sales paused'
          ) : ev.from_price == null ? (
            'Tickets'
          ) : ev.from_price === 0 ? (
            <strong>Free</strong>
          ) : (
            <>
              From <strong>{cedisShort(ev.from_price, ev.currency)}</strong>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
