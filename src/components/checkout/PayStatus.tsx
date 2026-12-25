import { Loader2, LockKeyhole } from 'lucide-react';
import { ReactNode } from 'react';
import type { PayPhase } from './usePaymentConfirm';
import './checkout.css';

/** Shown in place of the pay button from the moment the payment window reports back until our server agrees. */
export function PayStatus({
  phase,
  onCheck,
  children,
}: {
  phase: PayPhase;
  onCheck: () => void;
  /** Somewhere else to go while waiting, e.g. "My trips". */
  children?: ReactNode;
}) {
  if (phase === 'confirming')
    return (
      <section className="pay-status" role="status">
        <Loader2 size={28} className="spin" aria-hidden="true" />
        <h1>Confirming your payment</h1>
        <p>
          We’re checking with the payment provider. This usually takes a few seconds, so please keep this page open.
        </p>
      </section>
    );
  return (
    <section className="pay-status" role="status">
      <h1>We’re waiting for confirmation</h1>
      <p>
        The payment provider hasn’t confirmed your payment yet. If money left your account, please don’t pay again: this
        page updates as soon as the payment comes through.
      </p>
      <div className="pay-actions">
        <button type="button" className="button button-primary" onClick={onCheck}>
          Check again
        </button>
        {children}
      </div>
    </section>
  );
}

export function PayTrust() {
  return (
    <p className="pay-trust">
      <LockKeyhole size={15} aria-hidden="true" /> Paid securely through Paystack. Lotnis never sees your card number or
      PIN.
    </p>
  );
}

/** The drawn tick. Only for a payment or order the server has confirmed. */
export function SuccessMark() {
  return (
    <svg className="done-check" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="24" />
      <path d="M16 27l7 7 14-15" />
    </svg>
  );
}
