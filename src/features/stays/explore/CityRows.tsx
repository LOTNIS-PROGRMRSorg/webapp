import '@/features/home/home.css';
import { useEffect, useMemo, useState } from 'react';
import { StayRail } from '@/features/home/StayRail';
import { api } from '@/lib/api';
import type { Property } from '@/types';

/** One row of spaces per city that actually has listings, busiest first. */
export function CityRows() {
  const [stays, setStays] = useState<Property[] | null>(null);
  useEffect(() => {
    let live = true;
    api
      .searchProperties(new URLSearchParams({ page: '1', limit: '60', sortBy: 'created_at', sortOrder: 'desc' }))
      .then((r) => live && setStays(r.data))
      .catch(() => live && setStays([]));
    return () => {
      live = false;
    };
  }, []);
  const rows = useMemo(() => {
    const byCity = new Map<string, Property[]>();
    for (const stay of stays ?? []) {
      const city = stay.city?.trim();
      if (city) byCity.set(city, [...(byCity.get(city) ?? []), stay]);
    }
    const cities = [...byCity.entries()].filter(([, l]) => l.length >= 3).sort((a, b) => b[1].length - a[1].length);
    const top = cities.slice(0, 5).map(([city, list]) => ({ city: city as string | null, list }));
    const rest = [...byCity.entries()].filter(([c]) => !top.some((t) => t.city === c)).flatMap(([, l]) => l);
    return rest.length >= 2 ? [...top, { city: null, list: rest.slice(0, 20) }] : top;
  }, [stays]);

  if (stays === null)
    return <div className="lp">{<StayRail stays={[]} title="Popular cities" to="/explore" loading />}</div>;
  return (
    <div className="lp">
      {rows.map(({ city, list }) => (
        <StayRail
          key={city ?? 'more'}
          stays={list}
          title={city ? `Popular spaces in ${city}` : 'More spaces across Ghana'}
          to={city ? `/explore?city=${encodeURIComponent(city)}` : '/explore'}
          loading={false}
        />
      ))}
    </div>
  );
}
