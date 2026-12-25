import { useEffect, useState } from 'react';
import { ServiceCard } from '@/components/cards';
import { Rail, RailSkeleton } from '@/components/rail';
import { marketApi, type ServiceCard as Card } from '@/lib/api/market';

/** Top-rated local services on the home page; hidden when there are none. */
export function ServiceRail() {
  const [items, setItems] = useState<Card[] | null>(null);
  useEffect(() => {
    let live = true;
    marketApi
      .search({ sort: 'top', page: 1, limit: 12 })
      .then((r) => live && setItems(r.data))
      .catch(() => live && setItems([]));
    return () => {
      live = false;
    };
  }, []);
  if (items && !items.length) return null;
  return (
    <Rail title="People who can help" to="/services" linkLabel="All services" busy={!items}>
      {items ? items.map((s) => <ServiceCard key={s.id} s={s} />) : <RailSkeleton />}
    </Rail>
  );
}
