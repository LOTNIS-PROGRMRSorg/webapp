import { formatPrice, periodLabel } from '@/lib/format';
import type { Property } from '@/types';

/** "GHS 2,000 / month", or "From GHS 100 / night" when only rooms are priced. */
export function priceOf(p: Property): { from: boolean; amount: string; per: string } | null {
  const currency = p.currency || 'GHS';
  if (p.price != null)
    return { from: false, amount: formatPrice(currency, p.price), per: periodLabel(p.pricing_period) };
  const rooms = (p.rooms ?? []).filter((r) => r.price_per_period != null);
  if (!rooms.length) return null;
  const cheapest = rooms.reduce((a, b) => (b.price_per_period < a.price_per_period ? b : a));
  return {
    from: true,
    amount: formatPrice(cheapest.currency || currency, cheapest.price_per_period),
    per: periodLabel(cheapest.pricing_period || p.pricing_period),
  };
}
