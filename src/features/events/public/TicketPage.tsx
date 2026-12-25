import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '@/lib/seo/seo';
import { fmtDateTime, fmtRange, QrImage, TicketStatusPill } from '@/features/events/eventUi';
import { eventApi, TicketView } from '@/lib/api/events';
import { errText } from './eventShared';
import { showsCode, voidLabel } from './ticketState';
import '@/features/events/events.css';

// ── Single ticket page (the one people show at the gate) ──────────────────────

export function TicketPage() {
  const { code = '' } = useParams();
  const [view, setView] = useState<TicketView | null>(null);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    eventApi
      .ticket(code)
      .then(setView)
      .catch((e) => setError(errText(e, 'Ticket not found')));
  }, [code]);

  const sendReview = async () => {
    setBusy(true);
    try {
      await eventApi.review(code, { rating, comment: comment.trim() || undefined });
      setSent(true);
    } catch (e) {
      setError(errText(e, 'Unable to send your review'));
    } finally {
      setBusy(false);
    }
  };
  if (error && !view)
    return (
      <div className="page">
        <div className="list-empty">
          <h1>We couldn’t open this ticket</h1>
          <p>{error}</p>
          <Link className="button button-secondary" to="/my-tickets">
            My tickets
          </Link>
        </div>
      </div>
    );
  if (!view)
    return (
      <div className="page">
        <div className="skeleton-hero" aria-busy="true" />
      </div>
    );
  const { ticket, event } = view;
  const usable = ticket.status === 'valid' && event.status !== 'cancelled';
  const note = {
    valid: 'Show this code at the gate. It works once.',
    used: `Scanned${ticket.used_at ? ` ${fmtDateTime(ticket.used_at)}` : ''}. This ticket has been used.`,
    refund_pending: 'A refund is being reviewed, so this ticket is paused.',
    refunded: 'This ticket was refunded and can no longer be used.',
    cancelled: 'This ticket was cancelled.',
    void: 'This ticket is not valid.',
  }[ticket.status];
  return (
    <div className="page">
      <Seo title={`Ticket — ${event.title}`} description="Your event ticket." noindex />
      <div className="pass-wrap">
        <article className={`pass${usable ? '' : ' is-off'}`}>
          <header>
            <h1>{event.title}</h1>
            <dl>
              <div>
                <dt>When</dt>
                <dd>{fmtRange(event.starts_at, event.ends_at)}</dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>
                  {event.venue_name}, {event.city}
                </dd>
              </div>
              <div>
                <dt>Ticket</dt>
                <dd>{ticket.type}</dd>
              </div>
              {ticket.holder_name && (
                <div>
                  <dt>Name</dt>
                  <dd>{ticket.holder_name}</dd>
                </div>
              )}
            </dl>
          </header>
          <div className="pass-code">
            {showsCode(ticket.status) ? (
              <QrImage value={ticket.code} size={240} label={`Ticket ${ticket.code}`} />
            ) : (
              <div className="pass-void">{voidLabel(ticket.status)}</div>
            )}
            <code>{ticket.code}</code>
            {!usable && ticket.status !== 'valid' && <TicketStatusPill status={ticket.status} />}
            <p>{event.status === 'cancelled' ? 'This event was cancelled.' : note}</p>
          </div>
        </article>

        {event.postponed && (
          <div className="callout callout-warn">
            <div>
              <b>Postponed to {fmtDateTime(event.starts_at)}</b>
              <p>This ticket stays valid.</p>
            </div>
          </div>
        )}
        {event.entry_rules && (
          <p className="od-text">
            <b>Entry rules.</b> {event.entry_rules}
          </p>
        )}
        {view.can_review && !sent && (
          <section className="od-block">
            <h2>How was it?</h2>
            <p className="od-text">You were there, so your review is marked as a verified attendee.</p>
            <div className="pass-rate" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  role="radio"
                  aria-checked={n === rating}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  className={n <= rating ? 'on' : ''}
                  onClick={() => setRating(n)}
                >
                  <Star size={28} strokeWidth={1.4} />
                </button>
              ))}
            </div>
            <label className="fld">
              Tell others what it was like
              <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button type="button" className="button button-primary" disabled={!rating || busy} onClick={sendReview}>
              {busy ? 'Sending…' : 'Post review'}
            </button>
          </section>
        )}
        {(sent || view.review) && (
          <div className="notice notice-ok" role="status">
            <span>Thanks, your review is posted.</span>
          </div>
        )}
        <div className="od-links">
          <Link className="button button-secondary" to={`/events/${event.slug}`}>
            Event page
          </Link>
        </div>
      </div>
    </div>
  );
}
