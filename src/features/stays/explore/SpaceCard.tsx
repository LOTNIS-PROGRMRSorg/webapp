import { useRef, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { norm } from '@/lib/maps/places';
import type { CatalogCity, Property } from '@/types';
import { CardPrice } from '@/components/cards/ListingCard';
import { priceOf } from './spacePrice';

const MAX_PHOTOS = 5;

/** The neighbourhood a space is in, read from its address: a known area of its city, or the
 *  place named just before the city. Returns nothing rather than guessing a road name. */
export function areaOf(p: Property, cities: CatalogCity[] = []): string | undefined {
  const parts = (p.formatted_address ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return undefined;
  const cityName = norm(p.city ?? '');
  const city = cities.find((c) => norm(c.name) === cityName);
  const alias = city?.aliases.find((a) => norm(a) !== cityName && parts.some((part) => norm(part) === norm(a)));
  if (alias) return alias;
  const at = parts.findIndex((part) => norm(part) === cityName || /district|municipal|metropolitan/i.test(part));
  const before = at > 0 ? parts[at - 1] : undefined;
  if (
    before &&
    before.length <= 24 &&
    norm(before) !== norm(p.name) &&
    !/\d|road|street|avenue|\bst\b|bypass|highway|post office|junction|bar|grill|hotel|residence/i.test(before)
  )
    return before;
  return undefined;
}

export const kindOf = (p: Property) =>
  p.sub_type ? (p.sub_type.charAt(0).toUpperCase() + p.sub_type.slice(1)).replace(/-/g, ' ') : 'Space';

function dealOf(p: Property) {
  if (p.discount_label) return p.discount_label;
  if (!p.discount_value) return null;
  return p.discount_type === 'percentage'
    ? `${p.discount_value}% off`
    : `${p.currency || 'GHS'} ${p.discount_value} off`;
}

function unitsOf(p: Property) {
  const total = p.total_units ?? 0;
  const left = p.available_units;
  if (total < 2 || left == null) return null;
  if (left <= 0) return { text: 'Fully booked', low: false, full: true };
  return { text: `${left} left`, low: left <= 2, full: false };
}

const photos = (p: Property) =>
  [...(p.property_images ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .slice(0, MAX_PHOTOS)
    .map((i) => i.public_url);

export function SpaceCard({
  property: p,
  area,
  saved,
  highlighted,
  onToggleSave,
  onHover,
  onOpen,
}: {
  property: Property;
  area?: string;
  saved: boolean;
  highlighted?: boolean;
  onToggleSave: () => void;
  onHover?: (id: string | null) => void;
  onOpen?: () => void;
}) {
  const images = photos(p);
  const [index, setIndex] = useState(0);
  const photoRow = useRef<HTMLDivElement>(null);
  const kind = kindOf(p);
  const price = priceOf(p);
  const deal = dealOf(p);
  const units = unitsOf(p);
  // One label at most: scarcity first, then a deal.
  const tag = units?.low || units?.full ? { text: units.text, warm: false } : deal ? { text: deal, warm: true } : null;
  const href = `/stays/${p.id}`;
  const place = [area, p.city].filter(Boolean).join(', ');
  const go = (step: number) => {
    const el = photoRow.current;
    if (!el) return;
    const next = Math.min(images.length - 1, Math.max(0, index + step));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <article
      className={`card sp-card${highlighted ? ' is-hl' : ''}`}
      onMouseEnter={() => onHover?.(p.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className="card-media">
        {images.length ? (
          <div
            className="sp-track"
            ref={photoRow}
            onScroll={(e) =>
              setIndex(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))
            }
          >
            {images.map((src, i) => (
              <img key={src} src={src} alt="" loading={i ? 'lazy' : undefined} decoding="async" />
            ))}
          </div>
        ) : (
          <span className="card-ph">
            <Building2 size={28} strokeWidth={1.4} />
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="sp-flip">
          <button
            type="button"
            aria-label={`Previous photo of ${p.name}`}
            disabled={index === 0}
            onClick={() => go(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label={`Next photo of ${p.name}`}
            disabled={index === images.length - 1}
            onClick={() => go(1)}
          >
            <ChevronRight size={18} />
          </button>
          <span aria-hidden="true">
            {images.map((src, i) => (
              <i key={src} className={i === index ? 'on' : ''} />
            ))}
          </span>
        </div>
      )}
      {tag && <span className={`card-tag${tag.warm ? ' is-warm' : ''}`}>{tag.text}</span>}
      <div className="card-save">
        <button
          type="button"
          className={`fav-btn${saved ? ' is-on' : ''}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
          onClick={onToggleSave}
        >
          <Heart size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="card-body">
        <h3>
          <Link to={href} className="card-link" onClick={onOpen}>
            {p.name}
          </Link>
          {p.rating ? (
            <span
              className="card-rating"
              aria-label={`Rated ${p.rating.toFixed(1)} out of 5${p.review_count ? ` from ${p.review_count} reviews` : ''}`}
            >
              <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" /> {p.rating.toFixed(1)}
            </span>
          ) : null}
        </h3>
        <p>
          {kind} in {place || 'Ghana'}
          {p.distance_km != null && `, ${p.distance_km} km away`}
        </p>
        <CardPrice price={price} />
      </div>
    </article>
  );
}
