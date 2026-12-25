import { PillAnchorTabs } from '@/components/tabs';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '@/lib/seo/seo';
import { eventApi, EventDetail } from '@/lib/api/events';
import { VoteShowcase } from '@/features/voting';
import { ReportSection } from '@/features/reports/ReportSection';
import { track, useTrackView } from '@/lib/track';
import { rememberItem } from '@/features/favorites/recentItems';
import { errText } from './eventShared';
import { TicketBuyer } from './TicketBuyer';
import {
  AboutSection,
  EventHero,
  EventNotices,
  GoodToKnow,
  OrganiserTerms,
  eventJsonLd,
  ReviewsSection,
} from './detail';
import { cedis, fmtDate } from '@/features/events/eventUi';
import { HostCard } from '@/components/cards';
import '@/features/events/events.css';

// ── Event page ────────────────────────────────────────────────────────────────

export function EventPage() {
  const { slug = '' } = useParams();
  const [ev, setEv] = useState<EventDetail | null>(null);
  const [error, setError] = useState('');
  const [query] = useSearchParams();
  const wanted = query.get('tab');
  useTrackView('event', ev?.id);
  useEffect(() => {
    if (ev)
      rememberItem({
        kind: 'event',
        id: ev.id,
        title: ev.title,
        image: ev.cover_image_url,
        meta: ev.city ?? undefined,
        href: `/events/${ev.slug}`,
      });
  }, [ev]);
  const tickets = useRef<HTMLElement>(null);
  const counted = useRef(false);
  const [ticketsInView, setTicketsInView] = useState(false);
  const [reviews, setReviews] = useState<Awaited<ReturnType<typeof eventApi.reviews>>>([]);
  useEffect(() => {
    setEv(null);
    setError('');
    eventApi
      .get(slug)
      .then((e) => {
        setEv(e);
        eventApi
          .reviews(slug)
          .then(setReviews)
          .catch(() => {});
      })
      .catch((e) => setError(errText(e, 'Event not found')));
  }, [slug]);

  // Links like ?tab=vote land on that section.
  useEffect(() => {
    if (!ev) return;
    // Without an explicit ?tab= the page always opens at the top, never on the map/sidebar.
    if (!wanted && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    if (!wanted) return;
    const id = wanted === 'tickets' || wanted === 'about' || wanted === 'vote' || wanted === 'reviews' ? wanted : null;
    if (id) window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 50);
  }, [ev, wanted]);

  // Phones: the price bar steps aside while the tickets themselves are on screen.
  useEffect(() => {
    const el = tickets.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setTicketsInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ev]);

  if (error)
    return (
      <div className="page">
        <Link className="back-link" to="/events">
          All events
        </Link>
        <div className="list-empty">
          <h1>We couldn’t open this event</h1>
          <p>{error}</p>
          <Link className="button button-secondary" to="/events">
            See what’s on
          </Link>
        </div>
      </div>
    );
  if (!ev)
    return (
      <div className="page">
        <div className="skeleton-hero" />
      </div>
    );

  const cancelled = ev.status === 'cancelled';
  const ended = new Date(ev.ends_at) < new Date();
  const canBuy = !cancelled && !ended && ev.status === 'published';
  const sections = [
    { id: 'about', label: 'About' },
    ...(ev.voting ? [{ id: 'vote', label: 'Vote' }] : []),
    ...(ev.refund_summary.length || ev.terms ? [{ id: 'refunds', label: 'Refunds' }] : []),
    ...(reviews.length ? [{ id: 'reviews', label: 'Reviews' }] : []),
  ];
  // Counted once per visit, whichever way someone gets to the tickets.
  const countTickets = () => {
    if (counted.current) return;
    counted.current = true;
    track('event', ev.id, 'click_tickets');
  };
  const goToTickets = () => {
    countTickets();
    tickets.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page evd">
      <Seo
        title={`${ev.title} — tickets, ${ev.city}`}
        description={ev.summary || ev.description.slice(0, 160)}
        path={`/events/${ev.slug}`}
        image={ev.cover_image_url}
        imageAlt={ev.title}
        type="article"
        jsonLd={[eventJsonLd(ev)]}
        noindex={ev.status !== 'published'}
      />
      <Link className="back-link" to="/events">
        All events
      </Link>
      <EventNotices ev={ev} />
      <EventHero ev={ev} canBuy={canBuy} onTickets={goToTickets} />
      <div className="evd-layout">
        <div className="evd-main">
          {ev.voting && (
            <PillAnchorTabs
              label="Event sections"
              sections={sections}
              onJump={(id) => {
                if (id === 'vote') track('event', ev.id, 'click_vote');
              }}
            />
          )}
          <AboutSection ev={ev} />
          {ev.voting && <VoteShowcase ev={ev} />}
          <GoodToKnow ev={ev} />
          {ev.host?.name && (
            <section className="evd-block">
              <h2>Your organiser</h2>
              <HostCard host={ev.host} label="Organised by" />
            </section>
          )}
          <OrganiserTerms ev={ev} />
          <ReviewsSection ev={ev} reviews={reviews} />
        </div>
        <aside className="evd-buy" id="tickets" ref={tickets} aria-labelledby="tickets-title">
          <h2 id="tickets-title">{canBuy ? 'Tickets' : ended ? 'Ticket sales have ended' : 'Tickets'}</h2>
          <TicketBuyer ev={ev} disabled={!canBuy} onStart={countTickets} />
        </aside>
      </div>
      <ReportSection kind="event" target={{ event_id: ev.id }} subject={ev.title} />
      {canBuy && (
        <div className="evd-bar" data-hidden={ticketsInView || undefined}>
          <div>
            <b>
              {ev.from_price == null
                ? 'Tickets'
                : ev.from_price === 0
                  ? 'Free entry'
                  : `From ${cedis(ev.from_price, ev.currency)}`}
            </b>
            <small>{fmtDate(ev.starts_at, { weekday: 'short', day: 'numeric', month: 'short' })}</small>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={goToTickets}
            tabIndex={ticketsInView ? -1 : 0}
          >
            Get tickets
          </button>
        </div>
      )}
    </div>
  );
}
