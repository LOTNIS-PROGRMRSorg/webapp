import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ServiceCard } from '@/components/cards';
import { marketApi, type ServiceCard as Card } from '@/lib/api/market';

/** Top-rated local services on the home page; hidden when there are none. */
export function ServiceRail() {
  const rail = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Card[] | null>(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  useEffect(() => {
    let live = true;
    marketApi
      .search({ sort: 'top', page: 1, limit: 16 })
      .then((r) => live && setItems(r.data))
      .catch(() => live && setItems([]));
    return () => {
      live = false;
    };
  }, []);
  const updateEdges = useCallback(() => {
    const el = rail.current;
    if (el) setEdges({ atStart: el.scrollLeft <= 4, atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(updateEdges, [items, updateEdges]);
  const scroll = (dir: number) => {
    const el = rail.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  if (items && !items.length) return null;
  return (
    <section className="lp-section lp-container lp-stayrow" aria-label="Services">
      <div className="lp-section-head">
        <Link className="lp-rowtitle" to="/services">
          <h2>Local services near you</h2>
          <span className="lp-rowgo" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </Link>
        <div className="lp-head-tools">
          <button
            type="button"
            className="lp-arrow"
            aria-label="Previous services"
            disabled={edges.atStart}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="lp-arrow"
            aria-label="More services"
            disabled={edges.atEnd}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="lp-rail lp-rail-sm lp-rail-svc" ref={rail} onScroll={updateEdges} aria-busy={!items}>
        {items
          ? items.map((s) => <ServiceCard key={s.id} s={s} />)
          : Array.from({ length: 7 }, (_, i) => (
              <div className="lp-stay lp-skeleton" key={i} aria-hidden="true">
                <div className="lp-stay-media" />
                <i />
                <i />
              </div>
            ))}
      </div>
    </section>
  );
}
