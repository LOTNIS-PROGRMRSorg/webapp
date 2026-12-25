import type { TicketView } from '@/lib/api/events';

type Status = TicketView['ticket']['status'];

/** A ticket still carries its code while it can be shown at the gate, or after it was. */
export const showsCode = (status: Status) => status === 'valid' || status === 'used';

export const voidLabel = (status: Status) =>
  status === 'refund_pending' ? 'Refund pending' : status === 'refunded' ? 'Refunded' : 'Not valid';
