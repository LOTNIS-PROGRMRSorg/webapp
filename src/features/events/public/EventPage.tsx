import { PillAnchorTabs } from '@/components/tabs';
import { useEffect, useState } from 'react';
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
  EventSidebar,
  OrganiserTerms,
  eventJsonLd,
  ReviewsSection,
} from './detail';
import { useEventPalette } from './detail/useEventPalette';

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
  const theme = useEventPalette(ev?.cover_image_url, ev?.slug ?? slug);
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

  if (error)
    return (
      <div className="page">
        <Link className="back-link" to="/events">
          ← All events
        </Link>
        <div className="error-state">{error}</div>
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
  const sections = [
    { id: 'about', label: 'About' },
    { id: 'tickets', label: cancelled || ended ? 'Tickets' : 'Get tickets' },
    ...(ev.voting ? [{ id: 'vote', label: 'Vote' }] : []),
    { id: 'reviews', label: `Reviews${ev.rating ? ` (${ev.rating.count})` : ''}` },
  ];

  return (
    <div className="page evd" style={theme}>
      <div className="evd-backdrop" aria-hidden="true" />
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
        ← All events
      </Link>
      <EventHero ev={ev} canBuy={!cancelled && !ended && ev.status === 'published'} />
      <EventNotices ev={ev} />
      <PillAnchorTabs
        label="Event sections"
        sections={sections}
        onJump={(id) => {
          if (id === 'tickets') track('event', ev.id, 'click_tickets');
          if (id === 'vote') track('event', ev.id, 'click_vote');
        }}
      />
      <div className="evd-layout">
        <div className="evd-main">
          <AboutSection ev={ev} />
          <section className="evd-block" id="tickets">
            <h2 className="evd-h2">{cancelled || ended ? 'Tickets' : 'Choose your tickets'}</h2>
            <TicketBuyer ev={ev} disabled={cancelled || ended || ev.status !== 'published'} />
            <OrganiserTerms ev={ev} />
          </section>
          {ev.voting && <VoteShowcase ev={ev} />}
          <ReviewsSection ev={ev} reviews={reviews} />
        </div>
        <EventSidebar ev={ev} />
      </div>
      <ReportSection kind="event" target={{ event_id: ev.id }} subject={ev.title} />
    </div>
  );
}
