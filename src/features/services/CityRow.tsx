import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ServiceCard } from '@/components/cards';
import { marketApi, type ServiceCard as Card } from '@/lib/api/market';

const ROW_SIZE = 20;

/** One category as a horizontal row of small cards. It only fetches once it nears the viewport. */
export function CityRow({ city }: { city: string }) {
  const host = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  useEffect(() => {
    const el = host.current;
    if (!el || started) return;
    if (typeof IntersectionObserver === 'undefined') return setStarted(true);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setStarted(true);
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let live = true;
    setItems(null);
    setFailed(false);
    marketApi
      .search({ q: city, sort: 'top', page: 1, limit: ROW_SIZE })
      .then((r) => live && setItems(r.data))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [started, city]);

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
  const to = `/services?q=${encodeURIComponent(city)}`;
  return (
    <section className="svc-row" ref={host} aria-label={`Services in ${city}`}>
      <div className="svc-row-head">
        <Link className="svc-row-title" to={to}>
          <h2>Top services in {city}</h2>
          <span aria-hidden="true">
            <ArrowRight size={16} />
          </span>
        </Link>
        <div className="svc-row-arrows">
          <button
            type="button"
            aria-label={`Previous services in ${city}`}
            disabled={edges.atStart}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label={`More services in ${city}`}
            disabled={edges.atEnd}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      {failed ? (
        <p className="svc-inline-error" role="alert">
          Could not load services in {city}.
        </p>
      ) : (
        <div className="svc-rail" ref={rail} onScroll={updateEdges} aria-busy={!items}>
          {items
            ? items.map((s) => <ServiceCard key={s.id} s={s} />)
            : Array.from({ length: 6 }, (_, i) => <div key={i} className="svc-rail-skel" aria-hidden="true" />)}
        </div>
      )}
    </section>
  );
}
