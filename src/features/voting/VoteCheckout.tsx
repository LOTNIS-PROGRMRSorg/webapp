import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { AuthLink } from '@/features/auth/AuthModal';
import { Link, useNavigate } from 'react-router-dom';
import { getSession } from '@/lib/api';
import { cedis, forgetPayment, payWithPaystack, rememberPayment } from '@/features/events/eventUi';
import { PayTrust } from '@/components/checkout';
import { paymentFailed } from '@/lib/paystack';
import { eventApi, Quote } from '@/lib/api/events';
import { QuoteSummary } from '@/features/events/public/detail/QuoteSummary';
import { errText } from './votingShared';
import '@/features/events/events.css';

// ── Vote checkout (shared by the category page and the contestant page) ───────

export function VoteCheckout({
  eventId,
  lines,
  onClear,
}: {
  eventId: string;
  lines: Array<{ nominee_id: string; votes: number }>;
  onClear?: () => void;
}) {
  const navigate = useNavigate();
  const session = getSession();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [email, setEmail] = useState(session?.email || '');
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'' | 'confirming'>('');
  const [error, setError] = useState('');
  const key = JSON.stringify(lines);

  useEffect(() => {
    if (!lines.length) {
      setQuote(null);
      return;
    }
    const t = window.setTimeout(
      () =>
        eventApi
          .voteQuote(eventId, lines)
          .then((q) => {
            setQuote(q);
            setError('');
          })
          .catch((e) => {
            setQuote(null);
            setError(errText(e, 'Unable to price your votes'));
          }),
      250,
    );
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, key]);

  if (!lines.length) return null;
  const pay = async () => {
    setError('');
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) {
      setError('Enter your email. Your receipt goes there.');
      return;
    }
    if (!agree) {
      setError('Please accept the voting terms to continue.');
      return;
    }
    setBusy(true);
    try {
      const res = await eventApi.voteCheckout(eventId, {
        email: email.trim(),
        name: name.trim() || undefined,
        votes: lines,
        accepted_terms: true,
      });
      const reference = await payWithPaystack({
        email: email.trim(),
        amountPesewas: res.amount_pesewas ?? 0,
        currency: res.currency || 'GHS',
        reference: res.reference!,
        orderId: res.order_id,
      });
      if (!reference) {
        setError('Payment window closed. You have not been charged.');
        return;
      }
      rememberPayment(res.order_id, reference, res.access_token);
      setStage('confirming');
      try {
        await eventApi.confirm(res.order_id, reference, res.access_token);
        forgetPayment(res.order_id);
      } catch (e) {
        // Anything but a definite failure: the order page keeps checking, so nobody pays twice.
        if (paymentFailed(e)) {
          forgetPayment(res.order_id);
          throw new Error('That payment didn’t go through and you haven’t been charged. You can try again.');
        }
      }
      navigate(`/orders/${res.order_id}?token=${res.access_token}`);
    } catch (e) {
      setError(errText(e, 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
      setStage('');
    }
  };

  return (
    <div className="tk-details">
      {quote ? <QuoteSummary quote={quote} /> : <p className="tk-empty">Working out your total…</p>}
      <label className="fld">
        <span>
          Email <small>(for your receipt)</small>
        </span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
      </label>
      <label className="fld">
        <span>
          Name <small>(optional)</small>
        </span>
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </label>
      {!session && (
        <p className="tk-hint">
          No account needed. <AuthLink to="/my-tickets">Sign in</AuthLink> to keep your receipts together.
        </p>
      )}
      <label className="check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>
          I understand votes are final once paid and are only refunded if voting is cancelled. See the{' '}
          <Link to="/ticket-terms#voting" target="_blank">
            voting terms
          </Link>
          .
        </span>
      </label>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <button
        type="button"
        className="button button-primary button-lg button-wide"
        disabled={busy || !quote}
        onClick={pay}
      >
        {busy
          ? stage === 'confirming'
            ? 'Confirming your payment…'
            : 'Waiting for payment…'
          : quote
            ? `Pay ${cedis(quote.total, quote.currency)}`
            : 'Pay'}
      </button>
      {onClear && (
        <button type="button" className="button button-quiet button-wide" onClick={onClear} disabled={busy}>
          Clear my votes
        </button>
      )}
      <PayTrust />
    </div>
  );
}

export function VoteStepper({
  value,
  onChange,
  label,
  compact,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  compact?: boolean;
}) {
  const clamp = (n: number) => Math.max(0, Math.min(10000, n));
  return (
    <div className="vt-step">
      <div className="qty">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value === 0}
          aria-label="Fewer votes"
        >
          <Minus size={16} />
        </button>
        <input
          aria-label={label}
          inputMode="numeric"
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(clamp(Number(e.target.value.replace(/\D/g, '')) || 0))}
        />
        <button type="button" onClick={() => onChange(clamp(value + 1))} aria-label="More votes">
          <Plus size={16} />
        </button>
      </div>
      <div className="vt-quick">
        {(compact ? [10, 50] : [10, 50, 100]).map((k) => (
          <button type="button" key={k} onClick={() => onChange(clamp(value + k))}>
            +{k}
          </button>
        ))}
      </div>
    </div>
  );
}
