import { useCallback, useEffect, useRef, useState } from 'react';
import { forgetPayment, paymentFailed, recallPayment, rememberPayment } from '@/lib/paystack';

/**
 *  idle         nothing in progress
 *  opening      the payment window is opening or open
 *  confirming   the provider says paid; our server is checking with them
 *  unconfirmed  the check hasn't answered yes or no, so nobody should pay twice or be told they're booked
 */
export type PayPhase = 'idle' | 'opening' | 'confirming' | 'unconfirmed';

const RETRIES = 5;
const RETRY_MS = 6000;

/** The stretch between the payment window closing and our server saying the money arrived. */
export function usePaymentConfirm<T>(
  id: string,
  confirm: (reference: string) => Promise<T>,
  onPaid: (result: T) => void,
) {
  const [phase, setPhase] = useState<PayPhase>('idle');
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const latest = useRef({ confirm, onPaid });
  latest.current = { confirm, onPaid };

  const check = useCallback(
    async (reference: string, quiet = false) => {
      if (!quiet) setPhase('confirming');
      try {
        const result = await latest.current.confirm(reference);
        forgetPayment(id);
        setPhase('idle');
        latest.current.onPaid(result);
      } catch (e) {
        if (paymentFailed(e)) {
          forgetPayment(id);
          setPhase('idle');
          setError('That payment didn’t go through and you haven’t been charged. You can try again.');
        } else {
          setPhase('unconfirmed');
          setTries((n) => n + 1);
        }
      }
    },
    [id],
  );
  const settle = useCallback(
    (reference: string) => {
      rememberPayment(id, reference);
      setTries(0);
      return check(reference);
    },
    [id, check],
  );
  /** Finish a payment whose tab was closed before it was confirmed. */
  const resume = useCallback(() => {
    const saved = recallPayment(id);
    if (saved) void check(saved.reference);
  }, [id, check]);

  useEffect(() => {
    if (phase !== 'unconfirmed' || tries > RETRIES) return;
    const saved = recallPayment(id);
    if (!saved) return;
    const t = window.setTimeout(() => void check(saved.reference, true), RETRY_MS);
    return () => window.clearTimeout(t);
  }, [phase, tries, id, check]);

  return { phase, setPhase, error, setError, settle, resume };
}
