import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice, periodLabel, primaryImage } from '@/lib/format';
import type { Property } from '@/types';

/** One Airbnb-style row of small space cards, e.g. "Popular spaces in Accra". */
export function StayRail({
  stays,
  title,
  to,
  loading,
}: {
  stays: Property[];
  title: string;
  to: string;
  loading: boolean;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  const updateEdges = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setEdges({ atStart: rail.scrollLeft <= 4, atEnd: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    updateEdges();
  }, [stays.length, loading, updateEdges]);
  useEffect(() => {
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [updateEdges]);
  const scroll = (direction: number) => {
    const rail = railRef.current;
    rail?.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className="lp-section lp-container lp-stayrow" aria-label={title}>
      <div className="lp-section-head">
        <Link className="lp-rowtitle" to={to}>
          <h2>{title}</h2>
          <span className="lp-rowgo" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </Link>
        <div className="lp-head-tools">
          <button
            type="button"
            className="lp-arrow"
            aria-label="Previous stays"
            disabled={edges.atStart}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="lp-arrow"
            aria-label="More stays"
            disabled={edges.atEnd}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="lp-rail lp-rail-sm" ref={railRef} onScroll={updateEdges} aria-busy={loading}>
        {loading
          ? Array.from({ length: 7 }, (_, index) => (
              <div className="lp-stay lp-skeleton" key={index} aria-hidden="true">
                <div className="lp-stay-media" />
                <i />
                <i />
              </div>
            ))
          : stays.map((stay) => <StayCard key={stay.id} stay={stay} />)}
      </div>
    </section>
  );
}

export function StayCard({ stay }: { stay: Property }) {
  const image = primaryImage(stay);
  const kind = stay.sub_type ? stay.sub_type.charAt(0).toUpperCase() + stay.sub_type.slice(1) : 'Stay';
  const place = [stay.city, stay.country].filter(Boolean).join(', ');
  return (
    <Link className="lp-stay" to={`/stays/${stay.id}`}>
      <div className="lp-stay-media">
        {image ? (
          <img src={image} alt={`${stay.name} — ${kind.toLowerCase()} in ${stay.city ?? 'Ghana'}`} loading="lazy" />
        ) : (
          <div className="lp-stay-noimage">
            <Building2 size={26} />
            Photos coming soon
          </div>
        )}
        {stay.verified && (
          <span className="lp-badge">
            <BadgeCheck size={14} /> Verified
          </span>
        )}
      </div>
      <div className="lp-stay-body">
        <div className="lp-stay-row">
          <h3>{stay.name}</h3>
          {stay.rating ? (
            <span className="lp-rating">
              <Star size={13} strokeWidth={0} /> {stay.rating.toFixed(1)}
              {stay.review_count ? <small>({stay.review_count})</small> : null}
            </span>
          ) : (
            <span className="lp-new">New</span>
          )}
        </div>
        <p className="lp-stay-meta">
          {kind}
          {place ? ` · ${place}` : ''}
        </p>
        <p className="lp-price">
          <strong>{formatPrice(stay.currency, stay.price)}</strong>
          {stay.price != null && <span> {periodLabel(stay.pricing_period)}</span>}
        </p>
      </div>
    </Link>
  );
}
