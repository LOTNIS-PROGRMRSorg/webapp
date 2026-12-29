import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { CITY_COPY, SPACE_COPY } from '@/lib/seo/content.js';
import { rentLinks, type RentLink } from '@/lib/seo/pages.js';
import { UNITS } from './exploreFilters';

// The same for every page, so it is asked for once per visit.
let links: Promise<RentLink[]> | undefined;
const loadLinks = () =>
  (links ??= api
    .searchProperties(new URLSearchParams({ page: '1', limit: '100' }))
    .then((r) => rentLinks(r.data))
    .catch(() => {
      links = undefined;
      return [];
    }));

export function BrowseLinks({ type, city }: { type?: string; city?: string }) {
  const [all, setAll] = useState<RentLink[]>([]);
  useEffect(() => {
    let live = true;
    void loadLinks().then((rows) => live && setAll(rows));
    return () => {
      live = false;
    };
  }, []);
  // On a type or a city page: the same place, or the same kind of space, but not this very page.
  const near = all.filter((l) => (l.city === city) !== (l.type === type));
  const popular = (type || city ? near : all).slice(0, 10);
  return (
    <section className="ex-links reveal" aria-label="Explore more">
      {popular.length > 0 && (
        <div>
          <h2>{type || city ? 'Similar searches' : 'Popular searches'}</h2>
          <ul>
            {popular.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2>Browse by space</h2>
        <ul>
          {SPACE_COPY.map((s) => (
            <li key={s.slug}>
              <Link to={`/rent/${s.slug}`}>
                {s.label === 'Hotel / hostel'
                  ? 'Hotels & hostels'
                  : `${s.label.charAt(0).toUpperCase()}${s.label.slice(1)}s`}{' '}
                for rent
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2>Browse by city</h2>
        <ul>
          {CITY_COPY.map((c) => (
            <li key={c.slug}>
              <Link to={`/in/${c.slug}`}>Places to rent in {c.name}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2>Rent by</h2>
        <ul>
          {UNITS.slice(1).map(([v, l]) => (
            <li key={v}>
              <Link to={`/explore?pricingPeriod=${v}`}>{l} rentals</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
