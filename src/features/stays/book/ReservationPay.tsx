import { useEffect, useState } from 'react';
import { CreditCard, Smartphone } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getSession } from '@/lib/api';
import { reservationsApi, Reservation } from '@/lib/api/reservations';
import { StepIndicator } from '@/components/steppers';
import { OrderSummary, PayStatus, PayTrust, SuccessMark, usePaymentConfirm } from '@/components/checkout';
import { sortedImages } from '@/features/stays/bookingUi';
import { loadPaystackScript } from '@/lib/paystack';
import { money } from '@/lib/format';
import { prettyDay, prettyTime } from './calendar';
import './book.css';

type Method = 'mobile_money' | 'card';
const METHODS: Array<{ key: Method; title: string; sub: string; icon: typeof Smartphone }> = [
  { key: 'mobile_money', title: 'Mobile money', sub: 'MTN, Telecel or AirtelTigo', icon: Smartphone },
  { key: 'card', title: 'Card', sub: 'Visa or Mastercard', icon: CreditCard },
];
const STEPS = [
  { key: 'space', label: 'Space' },
  { key: 'when', label: 'Dates' },
  { key: 'details', label: 'Details' },
  { key: 'pay', label: 'Pay' },
];

const lineWhen = (b: Reservation['bookings'][number]) =>
  b.pricing_period === 'hour'
    ? `${prettyDay(b.start_date)}, ${prettyTime(b.starts_at.slice(11, 16))} to ${prettyTime(b.ends_at.slice(11, 16))}`
    : `${prettyDay(b.start_date)} to ${prettyDay(b.end_date)}`;

/** After the dates are held: wait for the host if they approve guests, pay once for every room, then the confirmation. */
export function ReservationPay() {
  const { id = '' } = useParams();
  const [r, setR] = useState<Reservation | null>(null);
  const [loadError, setLoadError] = useState('');
  const [method, setMethod] = useState<Method>('mobile_money');
  const session = getSession();
  const { phase, setPhase, error, setError, settle, resume } = usePaymentConfirm<Reservation>(
    id,
    (reference) => reservationsApi.confirm(id, reference),
    setR,
  );

  useEffect(() => {
    reservationsApi
      .get(id)
      .then((res) => {
        setR(res);
        if (!res.paid_at) resume();
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'We couldn’t load this reservation.'));
  }, [id, resume]);

  const pay = async () => {
    if (!r) return;
    const key = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined;
    if (!key) return setError('Payments are not configured yet. Contact Lotnis support.');
    setPhase('opening');
    setError('');
    try {
      const [{ reference, amount, currency }] = await Promise.all([
        reservationsApi.startPayment(r.id),
        loadPaystackScript(),
      ]);
      (window as any).PaystackPop.setup({
        key,
        email: session?.email || 'guest@lotnis.com',
        amount: Math.round(amount * 100),
        currency,
        ref: reference,
        channels: [method],
        metadata: { custom_fields: [{ display_name: 'Reservation', variable_name: 'reservation_id', value: r.id }] },
        callback: (res: { reference: string }) => void settle(res.reference),
        // Closing the window without paying; a finished payment is already being confirmed by now.
        onClose: () => setPhase((p) => (p === 'opening' ? 'idle' : p)),
      }).openIframe();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We couldn’t open the payment window.');
      setPhase('idle');
    }
  };

  if (loadError)
    return (
      <div className="page">
        <div className="error-state">{loadError}</div>
      </div>
    );
  if (!r)
    return (
      <div className="page">
        <div className="skeleton-hero" aria-busy="true" />
      </div>
    );

  const paid = Boolean(r.paid_at);
  const open = r.bookings.filter((b) => b.status === 'pending');
  const awaitingHost =
    !paid && r.requires_host_acceptance && open.some((b) => b.reservation_stage === 'awaiting_host_acceptance');
  const expired = !paid && !open.length;
  const cover = sortedImages(r.property?.property_images as never)[0] as { public_url: string } | undefined;
  const deadline = open.map((b) => b.host_acceptance_deadline).find(Boolean);

  const checking = !paid && (phase === 'confirming' || phase === 'unconfirmed');

  const summary = (
    <OrderSummary
      title={r.property?.name ?? 'Your stay'}
      subtitle={r.property?.city}
      cover={cover?.public_url ?? null}
      total={money(r.currency, r.total_charge)}
      totalLabel={paid ? 'Paid' : 'Total'}
    >
      <ul className="osum-lines">
        {r.bookings.map((b) => (
          <li key={b.id}>
            <div>
              <b>{b.room?.room_label ?? 'Whole place'}</b>
              <small>{lineWhen(b)}</small>
            </div>
            <span>{money(r.currency, b.final_amount)}</span>
          </li>
        ))}
      </ul>
    </OrderSummary>
  );

  return (
    <div className="page rv-page">
      <Link className="back-link" to="/trips">
        My trips
      </Link>
      <StepIndicator steps={STEPS} current={paid ? 4 : 3} label="Booking progress" />
      <div className="rv-layout">
        <div className="rv-main">
          {paid ? (
            <section className="rv-step">
              <SuccessMark />
              <h1 className="rv-done-title">You’re booked</h1>
              <p className="rv-lead">
                {r.bookings.length > 1 ? `All ${r.bookings.length} rooms are` : 'Your booking is'} confirmed at{' '}
                {r.property?.name}, and your host knows you’re coming.
              </p>
              <ul className="done-next">
                <li>
                  <b>Check-in from {prettyTime(r.property?.check_in_time ?? '14:00')}</b>
                  <span>
                    Check-out by {prettyTime(r.property?.check_out_time ?? '11:00')}. Details are in My trips.
                  </span>
                </li>
                <li>
                  <b>If plans change</b>
                  <span>
                    {r.bookings.length > 1 ? 'You can cancel one room and keep the others. ' : ''}Refunds follow the
                    cancellation policy you agreed to.
                  </span>
                </li>
                {r.bookings.some((b) => (b.security_deposit ?? 0) > 0) && (
                  <li>
                    <b>Your deposit</b>
                    <span>It comes back after check-out, less any itemised deductions, which you can review.</span>
                  </li>
                )}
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
          ) : checking ? (
            <PayStatus phase={phase} onCheck={resume}>
              <Link className="button button-quiet" to="/trips">
                My trips
              </Link>
            </PayStatus>
          ) : expired ? (
            <section className="rv-step">
              <h1>This reservation has ended</h1>
              <p className="rv-lead">The time to pay ran out, so the dates were released for other guests.</p>
              <div className="rv-actions">
                <Link className="button button-primary" to={`/stays/${r.property_id}`}>
                  Book again
                </Link>
              </div>
            </section>
          ) : awaitingHost ? (
            <section className="rv-step">
              <h1>Request sent</h1>
              <p className="rv-lead">
                Your host has 48 hours to reply
                {deadline
                  ? `, until ${new Date(deadline).toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' })}`
                  : ''}
                . We’ll notify you as soon as they accept, and you can pay here then. You haven’t been charged.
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
                Your dates are held for a short time. One payment secures{' '}
                {r.bookings.length > 1 ? `all ${r.bookings.length} rooms` : 'your booking'}.
              </p>
              <div className="rv-methods" role="radiogroup" aria-label="Payment method">
                {METHODS.map((m) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={method === m.key}
                    key={m.key}
                    className={`rv-method ${method === m.key ? 'on' : ''}`}
                    onClick={() => setMethod(m.key)}
                  >
                    <m.icon size={22} strokeWidth={1.6} aria-hidden="true" />
                    <span className="rv-method-tx">
                      <b>{m.title}</b>
                      <small>{m.sub}</small>
                    </span>
                    <span className="rv-radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
              {error && (
                <div className="form-error" role="alert">
                  {error}
                </div>
              )}
              <div className="rv-pay">
                <button
                  type="button"
                  className="button button-primary button-lg"
                  onClick={pay}
                  disabled={phase === 'opening'}
                >
                  {phase === 'opening' ? 'Waiting for payment…' : `Pay ${money(r.currency, r.total_charge)}`}
                </button>
                <PayTrust />
              </div>
            </section>
          )}
        </div>
        {summary}
      </div>
    </div>
  );
}
