import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryIcon } from '@/components/maps/CategoryIcon';
import type { ServiceCard as ServiceCardData } from '@/lib/api/market';
import { UNIT_NOUN } from '@/lib/api/market';
import { FavoriteButton } from '@/features/favorites/Favorites';
import { formatPrice } from '@/lib/format';
import './cards.css';

/** A provider's service: the work, who does it and where, and the starting rate. */
export function ServiceCard({ s, onHover }: { s: ServiceCardData; onHover?: (id: string | null) => void }) {
  const place = s.distance_km != null ? `${s.distance_km} km away` : s.city;
  return (
    <article className="card" onMouseEnter={() => onHover?.(s.id)} onMouseLeave={() => onHover?.(null)}>
      <div className="card-media">
        {s.photos[0] ? (
          <img src={s.photos[0]} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="card-ph">
            <CategoryIcon icon={s.category?.icon} size={34} />
          </span>
        )}
      </div>
      <div className="card-save">
        <FavoriteButton type="service" id={s.id} label={s.title} />
      </div>
      <div className="card-body">
        <h3>
          <Link className="card-link" to={`/services/${s.id}`}>
            {s.title}
          </Link>
          {s.rating != null && (
            <span className="card-rating" aria-label={`Rated ${s.rating.toFixed(1)} out of 5`}>
              <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" /> {s.rating.toFixed(1)}
            </span>
          )}
        </h3>
        <p>{[s.provider?.name, place].filter(Boolean).join(', ')}</p>
        <p className="card-price">
          <strong>{formatPrice(s.currency, s.rate)}</strong>{' '}
          {UNIT_NOUN[s.pricing_unit] === '30 min'
            ? 'for 30 min'
            : `${UNIT_NOUN[s.pricing_unit] === 'hour' ? 'an' : 'a'} ${UNIT_NOUN[s.pricing_unit]}`}
        </p>
      </div>
    </article>
  );
}
