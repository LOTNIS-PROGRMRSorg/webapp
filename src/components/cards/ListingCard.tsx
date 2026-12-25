import { Building2, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fmtDate } from '@/lib/dates';
import { formatPrice, money, periodLabel, primaryImage } from '@/lib/format';
import type { Property, Transaction } from '@/types';
import { FavoriteButton } from '@/features/favorites/Favorites';
import { priceOf } from '@/features/stays/explore/spacePrice';
import { RowCard, RowList } from './RowCard';
import './cards.css';

/** "GHS 500 / month", or "From GHS 300 / month" for room-only listings. */
export function startingPrice(property: Property): string {
  if (property.price != null)
    return `${formatPrice(property.currency, property.price)} / ${periodLabel(property.pricing_period)}`;
  const rooms = (property.rooms ?? []).filter((r) => !r.deleted_at);
  if (!rooms.length) return 'Price on request';
  const cheapest = rooms.reduce((a, b) => (b.price_per_period < a.price_per_period ? b : a));
  return `From ${money(cheapest.currency || property.currency, cheapest.price_per_period)} / ${periodLabel(cheapest.pricing_period || property.pricing_period)}`;
}

/** Type-specific facts (bedrooms for homes; ceiling height, loading access… for commercial). */
export function SpaceFacts({ property }: { property: Property }) {
  const yes = (v: boolean | null | undefined) => v === true;
  const facts: string[] = [
    property.bedrooms != null ? `${property.bedrooms} bedroom${property.bedrooms === 1 ? '' : 's'}` : '',
    property.bathrooms != null ? `${property.bathrooms} bathroom${property.bathrooms === 1 ? '' : 's'}` : '',
    property.max_guests != null ? `Up to ${property.max_guests} guests` : '',
    property.size_sqm != null ? `${property.size_sqm} m²` : '',
    property.ceiling_height_m != null ? `${property.ceiling_height_m} m ceiling` : '',
    yes(property.furnished) ? 'Furnished' : '',
    yes(property.utilities_included) ? 'Utilities included' : '',
    yes(property.power_backup) ? 'Power backup' : '',
    yes(property.loading_access) ? 'Loading access' : '',
    yes(property.access_24h) ? '24-hour access' : '',
  ].filter(Boolean);
  return facts.length ? (
    <ul className="fact-chips">
      {facts.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  ) : null;
}

/** Photo, name, place, price. Everything else waits on the page itself. */
export function PropertyCard({ property }: { property: Property }) {
  const image = primaryImage(property);
  const kind = property.sub_type ? property.sub_type.charAt(0).toUpperCase() + property.sub_type.slice(1) : 'Space';
  const price = priceOf(property);
  return (
    <article className="card">
      <div className="card-media">
        {image ? (
          <img
            src={image}
            alt={`${property.name}, ${kind.toLowerCase()} in ${property.city ?? 'Ghana'}`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="card-ph">
            <Building2 size={28} strokeWidth={1.4} />
          </span>
        )}
      </div>
      <div className="card-save">
        <FavoriteButton type="property" id={property.id} label={property.name} />
      </div>
      <div className="card-body">
        <h3>
          <Link className="card-link" to={`/stays/${property.id}`}>
            {property.name}
          </Link>
          {property.rating ? (
            <span className="card-rating" aria-label={`Rated ${property.rating.toFixed(1)} out of 5`}>
              <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" /> {property.rating.toFixed(1)}
            </span>
          ) : null}
        </h3>
        <p>
          {[kind, property.city].filter(Boolean).join(' in ')}
          {property.distance_km != null && `, ${property.distance_km} km away`}
        </p>
        <CardPrice price={price} />
      </div>
    </article>
  );
}

/** "GH₵450 a night", "From GH₵2,900 a month". */
export function CardPrice({ price }: { price: ReturnType<typeof priceOf> }) {
  return (
    <p className="card-price">
      {price ? (
        <>
          {price.from && 'From '}
          <strong>{price.amount}</strong> {/^[aeiou]|^hour/.test(price.per) ? 'an' : 'a'} {price.per}
        </>
      ) : (
        'Price on request'
      )}
    </p>
  );
}

export function TransactionRows({
  transactions,
  hostView = false,
}: {
  transactions: Transaction[];
  hostView?: boolean;
}) {
  return transactions.length ? (
    <RowList>
      {transactions.map((t) => (
        <RowCard
          key={t.id}
          title={t.property?.name || 'Accommodation'}
          subtitle={fmtDate(t.created_at)}
          status={<span className={`status status-${t.status}`}>{t.status}</span>}
          figure={money(t.currency, hostView ? t.host_payout : t.gross_amount)}
        />
      ))}
    </RowList>
  ) : (
    <div className="empty-state">No payments yet.</div>
  );
}
