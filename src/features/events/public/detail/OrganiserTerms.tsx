import { ChevronDown } from 'lucide-react';
import type { EventDetail } from '@/lib/api/events';

/** Refund rules in the open, with the organiser's own longer terms folded beneath them. */
export function OrganiserTerms({ ev }: { ev: EventDetail }) {
  if (!ev.terms && !ev.refund_summary.length) return null;
  return (
    <section className="evd-block" id="refunds">
      <h2>If your plans change</h2>
      {ev.refund_summary.length > 0 && (
        <ul className="evd-ticks">
          {ev.refund_summary.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      {ev.terms && (
        <details className="evd-terms">
          <summary>
            Organiser’s terms <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <p>{ev.terms}</p>
        </details>
      )}
    </section>
  );
}
