import { ReportDialog } from '@/components/modals';
import { useEffect, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { SuccessMark } from '@/components/checkout';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '@/lib/seo/seo';
import {
  cedis,
  fmtDate,
  fmtDateTime,
  fmtRange,
  forgetPayment,
  QrImage,
  recallPayment,
  TicketStatusPill,
} from '@/features/events/eventUi';
import { eventApi, OrderView } from '@/lib/api/events';
import { errText } from './eventShared';
import { showsCode, voidLabel } from './ticketState';
import '@/features/events/events.css';

// ── Order page (receipt, tickets, refund requests) ────────────────────────────

export function OrderPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token') || undefined;
  const [view, setView] = useState<OrderView | null>(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () =>
    eventApi
      .order(id, token)
      .then(async (v) => {
        // A buyer who paid but whose tab closed before confirming: finish it now.
        const saved = recallPayment(id);
        if (v.order.status === 'pending' && saved) {
          try {
            v = await eventApi.confirm(id, saved.reference, saved.token);
            forgetPayment(id);
          } catch {
            /* shown as unconfirmed below, and tried again shortly */
          }
        }
        setView(v);
        setError('');
      })
      .catch((e) => setError(errText(e, 'Unable to load this order')));
  useEffect(() => {
    load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [id, token]);

  // Paid but not confirmed yet: keep asking for a minute, so the page updates by itself.
  const pending = view?.order.status === 'pending';
  const [checks, setChecks] = useState(0);
  useEffect(() => {
    if (!pending || checks >= 10) return;
    const t = window.setTimeout(() => void load().finally(() => setChecks((n) => n + 1)), 6000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, checks]);

  const requestRefund = async () => {
    setBusy(true);
    setMsg('');
    try {
      await eventApi.requestRefund(id, { token, ticket_ids: picked, reason });
      setPicked([]);
      setReason('');
      setMsg('Refund requested. We paused those tickets and emailed you.');
      await load();
    } catch (e) {
      setMsg(errText(e, 'Unable to request a refund'));
    } finally {
      setBusy(false);
    }
  };

  if (error)
    return (
      <div className="page">
        <div className="list-empty">
          <h1>We couldn’t open this order</h1>
          <p>{error}</p>
          <button type="button" className="button button-primary" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </div>
    );
  if (!view)
    return (
      <div className="page">
        <div className="skeleton-hero" aria-busy="true" />
      </div>
    );
  const { order, event, tickets } = view;
  const paid = ['paid', 'partially_refunded', 'refunded'].includes(order.status);
  const refundable = tickets.filter((t) => t.refundable);
  const vote = order.kind === 'vote';
  const heading = paid
    ? vote
      ? 'Your votes are in'
      : 'You’re going'
    : pending
      ? 'Waiting for your payment'
      : order.status === 'needs_refund'
        ? 'Your payment is being refunded'
        : 'This order isn’t active';
  const message = paid
    ? vote
      ? `Thank you for voting in ${event.title}.`
      : `Your tickets for ${event.title} are ready. We’ve emailed them to you too.`
    : pending
      ? 'If you’ve paid, please don’t pay again: this page updates as soon as the payment is confirmed. If you didn’t pay, nothing has been charged and you can start again from the event.'
      : order.status === 'needs_refund'
        ? 'The tickets sold out before your payment was confirmed. You’ll be refunded in full.'
        : 'It expired or was cancelled, so there are no tickets on it.';

  return (
    <div className="page od">
      <Seo title="Your order" description="Your tickets and receipt." noindex />
      <div className="done-card">
        {paid && <SuccessMark />}
        {pending && <Loader2 size={32} className="spin" aria-hidden="true" />}
        <h1>{heading}</h1>
        <p className="lead" role="status">
          {message}
        </p>
        <p className="od-when">
          <b>{fmtRange(event.starts_at, event.ends_at)}</b>
          {[event.venue_name, event.city].filter(Boolean).join(', ')}
        </p>
      </div>
      {event.postponed && (
        <div className="callout callout-warn">
          <div>
            <b>Postponed to {fmtDateTime(event.starts_at)}</b>
            <p>Your tickets are still valid.</p>
          </div>
        </div>
      )}
      {event.status === 'cancelled' && (
        <div className="callout callout-danger">
          <div>
            <b>This event was cancelled</b>
            <p>You’ll be refunded in full (the payment-processing fee is not refundable).</p>
          </div>
        </div>
      )}

      {!vote && tickets.length > 0 && (
        <section className="od-block">
          <h2>{tickets.length === 1 ? 'Your ticket' : 'Your tickets'}</h2>
          <div className="od-tickets">
            {tickets.map((t) => (
              <article className={`od-ticket${showsCode(t.status) ? '' : ' is-off'}`} key={t.id}>
                <div className="od-qr">
                  {showsCode(t.status) ? (
                    <QrImage value={t.code} size={132} label={`QR code for ticket ${t.code}`} />
                  ) : (
                    <span>{voidLabel(t.status)}</span>
                  )}
                </div>
                <div>
                  <h3>{t.ticket_type?.name}</h3>
                  <p>{t.holder_name || t.holder_email}</p>
                  <code>{t.code}</code>
                  {t.status !== 'valid' && <TicketStatusPill status={t.status} />}
                  <Link className="text-link" to={`/tickets/${t.code}`}>
                    Open ticket
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="od-block">
        <h2>{paid ? 'Receipt' : 'Order summary'}</h2>
        <dl className="osum-rows">
          {vote && view.votes ? (
            <div>
              <dt>
                {view.votes.reduce((sum, v) => sum + v.votes, 0).toLocaleString()} vote
                {view.votes.reduce((sum, v) => sum + v.votes, 0) === 1 ? '' : 's'}
              </dt>
              <dd>{cedis(order.subtotal, order.currency)}</dd>
            </div>
          ) : (
            <div>
              <dt>{vote ? 'Votes' : 'Tickets'}</dt>
              <dd>{cedis(order.subtotal, order.currency)}</dd>
            </div>
          )}
          {order.service_fee > 0 && (
            <div>
              <dt>Lotnis service fee</dt>
              <dd>{cedis(order.service_fee, order.currency)}</dd>
            </div>
          )}
          {order.processing_fee > 0 && (
            <div>
              <dt>Payment processing</dt>
              <dd>{cedis(order.processing_fee, order.currency)}</dd>
            </div>
          )}
          {order.refunded_amount > 0 && (
            <div>
              <dt>Refunded</dt>
              <dd>−{cedis(order.refunded_amount, order.currency)}</dd>
            </div>
          )}
        </dl>
        <div className="osum-total">
          <span>{paid ? 'Paid' : 'Total'}</span>
          <b>{cedis(order.total, order.currency)}</b>
        </div>
        <p className="osum-note">
          Order {order.id.slice(0, 8).toUpperCase()}, {order.buyer_email}
        </p>
      </section>

      {!vote && paid && (
        <section className="od-block">
          <h2>Refunds</h2>
          <p className="od-text">
            {view.refund.eligible
              ? `You can ask for ${view.refund.percent === 100 ? 'a full refund' : `a ${view.refund.percent}% refund`} of the ticket price. The payment-processing fee isn’t refundable.`
              : view.refund.reason === 'no_refunds'
                ? 'This organiser doesn’t offer refunds, except if the event is cancelled.'
                : view.refund.reason === 'too_late'
                  ? 'The refund window for this event has closed.'
                  : view.refund.reason === 'event_started'
                    ? 'The event has started, so tickets can no longer be refunded.'
                    : view.refund.reason === 'postponed_carry_over'
                      ? 'The event was postponed and tickets stay valid for the new date.'
                      : 'Refunds are not available right now.'}
          </p>
          {refundable.length > 0 && (
            <details className="od-refund">
              <summary>
                Ask for a refund <ChevronDown size={16} aria-hidden="true" />
              </summary>
              {refundable.map((t) => (
                <label className="check" key={t.id}>
                  <input
                    type="checkbox"
                    checked={picked.includes(t.id)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))}
                  />
                  <span>
                    {t.ticket_type?.name}, {t.holder_name || t.holder_email}
                  </span>
                </label>
              ))}
              <label className="fld">
                <span>
                  Reason <small>(optional)</small>
                </span>
                <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button
                type="button"
                className="button button-primary"
                disabled={!picked.length || busy}
                onClick={requestRefund}
              >
                {busy
                  ? 'Sending…'
                  : picked.length
                    ? `Request refund for ${picked.length} ticket${picked.length === 1 ? '' : 's'}`
                    : 'Choose tickets to refund'}
              </button>
            </details>
          )}
          {msg && (
            <div
              className={msg.startsWith('Refund requested') ? 'notice notice-ok' : 'form-error'}
              role={msg.startsWith('Refund requested') ? 'status' : 'alert'}
            >
              <span>{msg}</span>
            </div>
          )}
          {view.refund_requests.length > 0 && (
            <ul className="od-requests">
              {view.refund_requests.map((r) => (
                <li key={r.id}>
                  <div>
                    <b>{cedis(r.amount, order.currency)}</b>
                    <small>
                      {[
                        r.trigger === 'buyer_request' ? 'Your request' : r.trigger.replace('_', ' '),
                        fmtDate(r.created_at),
                        r.admin_note,
                        r.refund_reference && `Ref ${r.refund_reference}`,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </small>
                  </div>
                  <span
                    className={`status status-${r.status === 'processed' ? 'confirmed' : r.status === 'rejected' || r.status === 'failed' ? 'cancelled' : 'pending'}`}
                  >
                    {r.status === 'processed' ? 'Sent' : r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="od-links">
        <Link className="button button-secondary" to={`/events/${event.slug}`}>
          Event page
        </Link>
        <Link className="button button-quiet" to="/events">
          More events
        </Link>
        {paid && (
          <button type="button" className="button button-quiet" onClick={() => setReporting(true)}>
            Report a problem
          </button>
        )}
      </div>
      {reporting && (
        <ReportDialog
          kind="ticket_order"
          target={{ order_id: order.id, token }}
          title={`Report a problem: ${event.title}`}
          audienceNote="The organiser and Lotnis can both see this report."
          onClose={() => setReporting(false)}
        />
      )}
    </div>
  );
}
