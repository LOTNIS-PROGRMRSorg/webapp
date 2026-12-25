import { cedis } from '@/features/events/eventUi';
import type { Quote } from '@/lib/api/events';

/** The itemised price: every line that makes up the total, fees included. */
export function QuoteSummary({ quote }: { quote: Quote }) {
  const row = (label: string, amount: number) => (
    <div key={label}>
      <dt>{label}</dt>
      <dd>{amount === 0 ? 'Free' : cedis(amount, quote.currency)}</dd>
    </div>
  );
  return (
    <>
      <dl className="osum-rows">
        {quote.lines.map((l) => (
          <div key={l.ticket_type_id ?? l.nominee}>
            <dt>
              {l.nominee ? `${l.votes} vote${l.votes === 1 ? '' : 's'} for ${l.nominee}` : `${l.quantity} × ${l.name}`}
            </dt>
            <dd>
              {l.nominee
                ? cedis(l.amount, quote.currency)
                : (l.unit_price ?? 0) === 0
                  ? 'Free'
                  : cedis((l.quantity ?? 0) * (l.unit_price ?? 0), quote.currency)}
            </dd>
          </div>
        ))}
        {quote.service_fee > 0 && row('Lotnis service fee', quote.service_fee)}
        {quote.processing_fee > 0 && row('Payment processing', quote.processing_fee)}
      </dl>
      <div className="osum-total">
        <span>Total</span>
        <b>{quote.total === 0 ? 'Free' : cedis(quote.total, quote.currency)}</b>
      </div>
    </>
  );
}
