import { useEffect, useMemo, useState } from 'react';
import { AuthLink } from '@/features/auth/AuthModal';
import { Link, useNavigate } from 'react-router-dom';
import { getSession } from '@/lib/api';
import { cedis, forgetPayment, payWithPaystack, rememberPayment } from '@/features/events/eventUi';
import { PayTrust } from '@/components/checkout';
import { paymentFailed } from '@/lib/paystack';
import { eventApi, EventDetail, Quote } from '@/lib/api/events';
import { errText } from './eventShared';
import { QuoteSummary, TicketCard } from './detail';

// ── Ticket picker + checkout ──────────────────────────────────────────────────

export function TicketBuyer({
  ev,
  disabled,
  onStart,
}: {
  ev: EventDetail;
  disabled: boolean;
  /** Called when someone starts choosing tickets. */
  onStart?: () => void;
}) {
  const navigate = useNavigate();
  const session = getSession();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [step, setStep] = useState<'pick' | 'details'>('pick');
  const [email, setEmail] = useState(session?.email || '');
  const [name, setName] = useState('');
  const [split, setSplit] = useState(false);
  const [holders, setHolders] = useState<Record<number, { email: string; name: string }>>({});
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'' | 'confirming'>('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{
    orderId: string;
    token: string;
    reference: string;
    amount: number;
    currency: string;
    /** What the order was made for. Anything edited since then needs a new order, not this one. */
    key: string;
  } | null>(null);

  const items = useMemo(
    () =>
      Object.entries(qty)
        .filter(([, n]) => n > 0)
        .map(([ticket_type_id, quantity]) => ({ ticket_type_id, quantity })),
    [qty],
  );
  const count = items.reduce((a, i) => a + i.quantity, 0);
  const tickets = useMemo(
    () => items.flatMap((i) => Array.from({ length: i.quantity }, () => i.ticket_type_id)),
    [items],
  );

  useEffect(() => {
    if (!items.length) {
      setQuote(null);
      return;
    }
    setQuoting(true);
    const t = window.setTimeout(
      () =>
        eventApi
          .quote(ev.id, items)
          .then((q) => {
            setQuote(q);
            setError('');
          })
          .catch((e) => {
            setQuote(null);
            setError(errText(e, 'Unable to price your tickets'));
          })
          .finally(() => setQuoting(false)),
      250,
    );
    return () => window.clearTimeout(t);
  }, [ev.id, items]);

  const change = (id: string, delta: number, max: number) =>
    setQty((q) => {
      const now = q[id] ?? 0;
      const min = Math.min(ev.ticket_types.find((t) => t.id === id)?.min_per_order || 1, max);
      let next = Math.max(0, Math.min(max, now + delta));
      // Some tickets only sell in twos or more: step straight to the minimum, and straight back to none.
      if (next > 0 && next < min) next = delta > 0 ? min : 0;
      const total = Object.values(q).reduce((a, b) => a + b, 0) - now + next;
      if (delta > 0 && total > ev.max_tickets_per_order) return q;
      return { ...q, [id]: next };
    });

  const finish = (orderId: string, token: string) => {
    forgetPayment(orderId);
    navigate(`/orders/${orderId}?token=${token}`);
  };
  const pay = async (p: NonNullable<typeof pending>, buyerEmail: string) => {
    const reference = await payWithPaystack({
      email: buyerEmail,
      amountPesewas: Math.round(p.amount * 100),
      currency: p.currency,
      reference: p.reference,
      orderId: p.orderId,
    });
    if (!reference) {
      setError(
        'You closed the payment window, so nothing was charged. Your tickets are held for a few minutes if you’d like to try again.',
      );
      return;
    }
    rememberPayment(p.orderId, reference, p.token);
    setStage('confirming');
    try {
      await eventApi.confirm(p.orderId, reference, p.token);
    } catch (e) {
      // The order page keeps checking a payment we couldn't confirm yet. Only a definite failure may be retried here.
      if (!paymentFailed(e)) return navigate(`/orders/${p.orderId}?token=${p.token}`);
      forgetPayment(p.orderId);
      throw new Error('That payment didn’t go through and you haven’t been charged. You can try again.');
    }
    finish(p.orderId, p.token);
  };
  const checkout = async () => {
    setError('');
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) {
      setError('Enter a valid email. Your tickets and receipt go there.');
      return;
    }
    if (split) {
      for (let i = 0; i < tickets.length; i++) {
        const h = holders[i]?.email?.trim();
        if (h && !/^\S+@\S+\.\S{2,}$/.test(h)) {
          setError(`Ticket ${i + 1}: that email isn't valid.`);
          return;
        }
      }
    }
    if (!agree) {
      setError('Please accept the refund policy and event terms to continue.');
      return;
    }
    const key = JSON.stringify([items, email.trim(), name.trim(), split && holders]);
    setBusy(true);
    try {
      if (pending && pending.key === key) {
        const fresh = await eventApi.newReference(pending.orderId, pending.token);
        const next = { ...pending, reference: fresh.reference };
        setPending(next);
        await pay(next, email.trim());
        return;
      }
      const res = await eventApi.checkout(ev.id, {
        email: email.trim(),
        name: name.trim() || undefined,
        accepted_terms: true,
        tickets: tickets.map((id, i) => ({
          ticket_type_id: id,
          holder_email: split ? holders[i]?.email?.trim() || undefined : undefined,
          holder_name: split ? holders[i]?.name?.trim() || undefined : undefined,
        })),
      });
      if (res.free) {
        finish(res.order_id, res.access_token);
        return;
      }
      const p = {
        orderId: res.order_id,
        token: res.access_token,
        reference: res.reference!,
        amount: (res.amount_pesewas ?? 0) / 100,
        currency: res.currency || ev.currency,
        key,
      };
      setPending(p);
      await pay(p, email.trim());
    } catch (e) {
      setError(errText(e, 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
      setStage('');
    }
  };

  const typeName = (id: string) => ev.ticket_types.find((t) => t.id === id)?.name || 'Ticket';
  if (!ev.ticket_types.length) return <p className="tk-empty">Tickets haven’t been added yet.</p>;
  const errorBox = error && (
    <div className="form-error" role="alert">
      {error}
    </div>
  );
  const holderAt = (i: number) => holders[i] ?? { email: '', name: '' };
  const setHolder = (i: number, patch: Partial<{ email: string; name: string }>) =>
    setHolders({ ...holders, [i]: { ...holderAt(i), ...patch } });

  if (step === 'details' && quote && count > 0)
    return (
      <div className="tk-details">
        <div className="tk-step">
          <h3>Where should we send them?</h3>
          <button type="button" className="evd-more" onClick={() => setStep('pick')} disabled={busy}>
            Change tickets
          </button>
        </div>
        {!session && (
          <p className="tk-hint">
            No account needed, just an email. <AuthLink to="/my-tickets">Sign in</AuthLink> to keep all your tickets in
            one place.
          </p>
        )}
        <label className="fld">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
          />
        </label>
        <label className="fld">
          <span>
            Name <small>(optional)</small>
          </span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        {count > 1 && (
          <label className="check">
            <input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} />
            <span>Send each ticket to a different person</span>
          </label>
        )}
        {split &&
          tickets.map((id, i) => (
            <fieldset className="tk-holder" key={i}>
              <legend>
                Ticket {i + 1}, {typeName(id)}
              </legend>
              <input
                type="email"
                aria-label={`Email for ticket ${i + 1}`}
                placeholder={`Email (or we use ${email || 'yours'})`}
                value={holderAt(i).email}
                onChange={(e) => setHolder(i, { email: e.target.value })}
              />
              <input
                aria-label={`Name on ticket ${i + 1}`}
                placeholder="Name on ticket"
                value={holderAt(i).name}
                onChange={(e) => setHolder(i, { name: e.target.value })}
              />
            </fieldset>
          ))}
        <QuoteSummary quote={quote} />
        <label className="check">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I accept the <a href="#refunds">refund policy and organiser’s terms</a> for this event, and Lotnis’s{' '}
            <Link to="/ticket-terms" target="_blank">
              ticket terms
            </Link>{' '}
            and{' '}
            <Link to="/terms" target="_blank">
              Terms of Use
            </Link>
            .
          </span>
        </label>
        {errorBox}
        <button
          type="button"
          className="button button-primary button-lg button-wide"
          onClick={checkout}
          disabled={busy}
        >
          {busy
            ? stage === 'confirming'
              ? 'Confirming your payment…'
              : quote.total === 0
                ? 'Getting your tickets…'
                : 'Waiting for payment…'
            : quote.total === 0
              ? 'Get my free tickets'
              : pending
                ? `Try again, ${cedis(quote.total, quote.currency)}`
                : `Pay ${cedis(quote.total, quote.currency)}`}
        </button>
        {quote.total > 0 && <PayTrust />}
      </div>
    );

  return (
    <div className="tk-pick">
      <div className="tk-list">
        {[...ev.ticket_types]
          .sort((a, b) => a.price - b.price)
          .map((t) => (
            <TicketCard
              key={t.id}
              ticket={t}
              ev={ev}
              qty={qty[t.id] ?? 0}
              live={t.status === 'on_sale' && !disabled}
              onChange={(delta, max) => {
                onStart?.();
                change(t.id, delta, max);
              }}
            />
          ))}
      </div>
      {count > 0 && quote && <QuoteSummary quote={quote} />}
      {errorBox}
      {!disabled && (
        <button
          type="button"
          className="button button-primary button-lg button-wide"
          onClick={() => setStep('details')}
          disabled={!count || !quote || quoting}
        >
          {!count ? 'Choose your tickets' : quoting ? 'Working out the total…' : 'Continue'}
        </button>
      )}
    </div>
  );
}
