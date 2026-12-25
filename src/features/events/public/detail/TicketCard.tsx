import { Minus, Plus } from 'lucide-react';
import { cedis, fmtDateTime } from '@/features/events/eventUi';
import type { EventDetail, TicketTypeView } from '@/lib/api/events';

const statusLine = (t: TicketTypeView, perOrderCap: number) =>
  t.status === 'sold_out'
    ? 'Sold out'
    : t.status === 'not_started'
      ? `On sale ${t.sales_start ? fmtDateTime(t.sales_start) : 'soon'}`
      : t.status === 'ended'
        ? 'Sales closed'
        : t.remaining != null
          ? `Only ${t.remaining} left`
          : t.max_per_order < perOrderCap
            ? `Up to ${t.max_per_order} per order`
            : '';

/** One kind of ticket: what it is, what it costs, how many. */
export function TicketCard({
  ticket,
  ev,
  qty,
  live,
  onChange,
}: {
  ticket: TicketTypeView;
  ev: EventDetail;
  qty: number;
  live: boolean;
  onChange: (delta: number, max: number) => void;
}) {
  const max = Math.min(ticket.max_per_order, ev.max_tickets_per_order, ticket.remaining ?? 50);
  const note = statusLine(ticket, ev.max_tickets_per_order);
  return (
    <div className={`tk${live ? '' : ' is-off'}`}>
      <div>
        <h3>{ticket.name}</h3>
        <b>{ticket.is_free ? 'Free' : cedis(ticket.price, ev.currency)}</b>
        {ticket.description && <p>{ticket.description}</p>}
        {note && <small>{note}</small>}
      </div>
      {live && (
        <div className="qty" role="group" aria-label={`${ticket.name} quantity`}>
          <button type="button" onClick={() => onChange(-1, max)} disabled={qty === 0} aria-label="Fewer">
            <Minus size={16} />
          </button>
          <output>{qty}</output>
          <button type="button" onClick={() => onChange(1, max)} disabled={qty >= max} aria-label="More">
            <Plus size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
