import { useEffect, useRef, useState } from 'react';
import { ServiceCard } from '@/components/cards';
import { CardSkeletons } from '@/components/listing';
import { Rail } from '@/components/rail';
import { marketApi, type ServiceCard as Card } from '@/lib/api/market';

const ROW_SIZE = 20;

/** The best-rated services in one city. It only fetches once it nears the viewport. */
export function CityRow({ city }: { city: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);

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

  if (failed || (items && !items.length)) return null;
  return (
    <div ref={host}>
      <Rail title={`Services in ${city}`} to={`/services?q=${encodeURIComponent(city)}`} busy={!items}>
        {items ? items.map((s) => <ServiceCard key={s.id} s={s} />) : <CardSkeletons count={6} />}
      </Rail>
    </div>
  );
}
