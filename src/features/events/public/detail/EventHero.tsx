import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { cedis, fmtDate, fmtTime } from '@/features/events/eventUi';
import type { EventDetail } from '@/lib/api/events';
import { mapsUrl } from '../eventShared';
import { FavoriteButton } from '@/features/favorites/Favorites';
import { track } from '@/lib/track';
import { ShareMenu } from '@/components/share/ShareMenu';
import { SITE_URL } from '@/lib/seo/seo';
import { eventShare } from '@/lib/shareCopy';

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** How soon, in the words people use. Nothing when it is far enough off that the date says it better. */
function howSoon(ev: EventDetail) {
  const now = new Date();
  const start = new Date(ev.starts_at);
  if (new Date(ev.ends_at) < now) return 'This event has ended';
  if (start <= now) return 'Happening now';
  const days = Math.round((startOfDay(start) - startOfDay(now)) / DAY);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days <= 14 ? `In ${days} days` : '';
}

/** The poster, and beside it everything a buyer needs to decide. */
export function EventHero({ ev, canBuy, onTickets }: { ev: EventDetail; canBuy: boolean; onTickets: () => void }) {
  const url = `${SITE_URL}/events/${ev.slug}`;
  const share = eventShare(ev, url);
  const soon = ev.status === 'cancelled' ? '' : howSoon(ev);
  return (
    <header className="evd-hero">
      <div className="evd-poster">
        {ev.cover_image_url ? (
          <img src={ev.cover_image_url} alt={ev.title} fetchPriority="high" />
        ) : (
          <Ticket size={48} strokeWidth={1.2} aria-hidden="true" />
        )}
      </div>

      <div className="evd-info">
        <p className="evd-kind">
          {ev.category}
          {soon && <span>{soon}</span>}
        </p>
        <h1>{ev.title}</h1>
        {ev.summary && <p className="evd-lede">{ev.summary}</p>}

        <ul className="evd-facts">
          <li>
            <CalendarDays size={20} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <b>{fmtDate(ev.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b>
              <span>
                {fmtTime(ev.starts_at)} – {fmtTime(ev.ends_at)}
                {ev.doors_open_at && `, doors ${fmtTime(ev.doors_open_at)}`}
              </span>
            </div>
          </li>
          <li>
            <MapPin size={20} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <b>{ev.venue_name}</b>
              <span>{[ev.address, ev.city].filter(Boolean).join(', ')}</span>
              <a href={mapsUrl(ev)} target="_blank" rel="noreferrer">
                Get directions
              </a>
            </div>
          </li>
        </ul>

        <div className="evd-cta title-actions">
          {canBuy && (
            <button type="button" className="button button-primary button-lg" onClick={onTickets}>
              {ev.has_free && ev.from_price === 0
                ? 'Get free tickets'
                : ev.from_price != null
                  ? `Tickets from ${cedis(ev.from_price, ev.currency)}`
                  : 'Get tickets'}
            </button>
          )}
          <FavoriteButton type="event" id={ev.id} label={ev.title} />
          <ShareMenu
            url={url}
            title={share.title}
            text={share.description}
            heading="Share this event"
            label="Share"
            onShare={() => track('event', ev.id, 'click_share')}
          />
        </div>
      </div>
    </header>
  );
}
