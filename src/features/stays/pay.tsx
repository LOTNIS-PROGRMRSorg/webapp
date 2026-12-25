import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getSession } from '@/lib/api';
import { OrderSummary, PayStatus, PayTrust, SuccessMark, usePaymentConfirm } from '@/components/checkout';
import { BookingProgress, sortedImages } from '@/features/stays/bookingUi';
import { money } from '@/lib/format';
import { fmtStay } from '@/lib/dates';
import { loadPaystackScript } from '@/lib/paystack';
import type { Booking } from '@/types';
import '@/features/stays/book/book.css';

/** Only what the server has confirmed counts as paid. */
const isSecured = (b: Booking) => !['pending', 'cancelled', 'rejected', 'expired'].includes(b.status);

function Summary({ booking, paid }: { booking: Booking; paid?: boolean }) {
  const c = booking.currency_snapshot;
  const cover = sortedImages(booking.property?.property_images)[0];
  return (
    <OrderSummary
      title={booking.property?.name || 'Your stay'}
      subtitle={fmtStay(booking.start_date, booking.end_date)}
      cover={cover?.public_url ?? null}
      total={money(c, booking.final_amount)}
      totalLabel={paid ? 'Paid' : 'Total'}
    >
      <dl className="osum-rows">
        <div>
          <dt>Stay</dt>
          <dd>{money(c, booking.total_amount ?? booking.final_amount)}</dd>
        </div>
        {booking.guest_service_fee ? (
          <div>
            <dt>Lotnis service fee</dt>
            <dd>{money(c, booking.guest_service_fee)}</dd>
          </div>
        ) : null}
        {booking.security_deposit ? (
          <div>
            <dt>Refundable deposit</dt>
            <dd>{money(c, booking.security_deposit)}</dd>
          </div>
        ) : null}
      </dl>
    </OrderSummary>
  );
}

function useBooking(id: string) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api
      .getMyBooking(id)
      .then(setBooking)
      .catch((err) => setError(err instanceof Error ? err.message : 'We couldn’t load this reservation.'));
  }, [id]);
  return { booking, error };
}

const Waiting = ({ error }: { error: string }) => (
  <div className="page">
    {error ? <div className="error-state">{error}</div> : <div className="skeleton-hero" aria-busy="true" />}
  </div>
);

/** Step 2 of 3: pay. */
export function PayPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { booking, error: loadError } = useBooking(id);
  const session = getSession();
  const { phase, setPhase, error, setError, settle, resume } = usePaymentConfirm(
    id,
    (reference) => api.confirmBooking(id, reference),
    () => navigate(`/booked/${id}`),
  );
  const unpaid = booking?.status === 'pending';
  useEffect(() => {
    if (unpaid) resume();
  }, [unpaid, resume]);

  const payNow = async () => {
    if (!booking) return;
    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined;
    if (!publicKey) {
      setError('Payments are not configured yet. Contact Lotnis support.');
      return;
    }
    setPhase('opening');
    setError('');
    try {
      await loadPaystackScript();
      const handler = (window as any).PaystackPop.setup({
        key: publicKey,
        email: session?.email || 'guest@lotnis.com',
        amount: Math.round(booking.final_amount * 100),
        currency: booking.currency_snapshot || 'GHS',
        ref: `LOTNIS-${booking.id}-${Date.now()}`,
        metadata: { custom_fields: [{ display_name: 'Booking', variable_name: 'booking_id', value: booking.id }] },
        callback: (response: { reference: string }) => void settle(response.reference),
        onClose: () => setPhase((p) => (p === 'opening' ? 'idle' : p)),
      });
      handler.openIframe();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t open the payment window.');
      setPhase('idle');
    }
  };

  if (!booking) return <Waiting error={loadError} />;
  const awaitingHost = booking.reservation_stage === 'awaiting_host_acceptance';
  const deadline = booking.payment_deadline_at ?? booking.payment_deadline;

  return (
    <div className="page rv-page">
      <Link className="back-link" to="/trips">
        My trips
      </Link>
      <BookingProgress step={2} />
      <div className="rv-layout">
        <div className="rv-main">
          {phase === 'confirming' || phase === 'unconfirmed' ? (
            <PayStatus phase={phase} onCheck={resume}>
              <Link className="button button-quiet" to="/trips">
                My trips
              </Link>
            </PayStatus>
          ) : awaitingHost ? (
            <section className="rv-step">
              <h1>Request sent</h1>
              <p className="rv-lead">
                Your host has 48 hours to reply. We’ll notify you as soon as they accept, and you can pay here then. You
                haven’t been charged.
              </p>
              <div className="rv-actions">
                <Link className="button button-primary" to="/trips">
                  View my trips
                </Link>
              </div>
            </section>
          ) : (
            <section className="rv-step">
              <h1>Pay for your stay</h1>
              <p className="rv-lead">
                {deadline
                  ? `Your dates are held until ${new Date(deadline).toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' })}. `
                  : ''}
                Pay by MTN, Telecel or AirtelTigo mobile money, or by Visa or Mastercard.
              </p>
              {error && (
                <div className="form-error" role="alert">
                  {error}
                </div>
              )}
              <div className="rv-pay">
                <button
                  type="button"
                  className="button button-primary button-lg"
                  onClick={payNow}
                  disabled={phase === 'opening'}
                >
                  {phase === 'opening'
                    ? 'Waiting for payment…'
                    : `Pay ${money(booking.currency_snapshot, booking.final_amount)}`}
                </button>
                <PayTrust />
              </div>
            </section>
          )}
        </div>
        <Summary booking={booking} />
      </div>
    </div>
  );
}

/** Step 3 of 3: confirmation, shown only when the server says the booking is paid. */
export function BookedPage() {
  const { id = '' } = useParams();
  const { booking, error } = useBooking(id);
  if (!booking) return <Waiting error={error} />;
  if (!isSecured(booking)) {
    const pending = booking.status === 'pending';
    return (
      <div className="page rv-page">
        <div className="done-card">
          <h1>{pending ? 'This booking isn’t paid yet' : 'This booking is no longer active'}</h1>
          <p className="lead">
            {pending
              ? 'We haven’t received a confirmed payment for it. If you’ve just paid, give it a moment and check My trips.'
              : 'You can see what happened, and any refund, in My trips.'}
          </p>
          <div className="pay-actions">
            <Link className="button button-primary" to={pending ? `/pay/${booking.id}` : '/trips'}>
              {pending ? 'Go to payment' : 'Go to my trips'}
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="page rv-page">
      <BookingProgress step={3} />
      <div className="rv-layout">
        <section className="rv-main rv-step">
          <SuccessMark />
          <h1 className="rv-done-title">You’re booked</h1>
          <p className="rv-lead">
            {booking.property?.name} is yours, {fmtStay(booking.start_date, booking.end_date)}. Your host knows you’re
            coming.
          </p>
          <ul className="done-next">
            <li>
              <b>Everything is in My trips</b>
              <span>Dates, the price breakdown and your host’s details.</span>
            </li>
            <li>
              <b>If plans change</b>
              <span>
                Cancel before check-in for a refund under the listing’s policy. Once you’ve moved in, give notice from
                My trips.
              </span>
            </li>
            <li>
              <b>If something isn’t right</b>
              <span>
                Tell us from My trips within 24 to 48 hours of checking in and we’ll pause your host’s payout while we
                look into it.
              </span>
            </li>
            {booking.security_deposit ? (
              <li>
                <b>Your deposit</b>
                <span>It comes back after you leave, less any itemised deductions, which you can review.</span>
              </li>
            ) : null}
          </ul>
          <div className="rv-actions">
            <Link className="button button-primary button-lg" to="/trips">
              Go to my trips
            </Link>
            <Link className="button button-quiet" to="/explore">
              Keep exploring
            </Link>
          </div>
        </section>
        <Summary booking={booking} paid />
      </div>
    </div>
  );
}
