import { ArrowRight, Languages, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ServiceCard } from '@/components/cards';
import { PillTabs } from '@/components/tabs';
import { CityRow } from './CityRow';
import { emojiFor } from '@/components/maps/categoryIcons';
import { EmptyState, ErrorState } from '@/components/ui';
import { Seo } from '@/lib/seo/seo';
import { marketApi, type ServiceCard as Card, type ServiceCategory } from '@/lib/api/market';
import { LANGUAGES } from '@/lib/serviceCatalog';
import './services.css';

const SORTS = [
  { key: 'nearest', label: 'Nearest' },
  { key: 'top', label: 'Top rated' },
  { key: 'price_asc', label: 'Price: low to high' },
  { key: 'price_desc', label: 'Price: high to low' },
  { key: 'new', label: 'Newest' },
];
const PAGE_SIZE = 20;
const ROWS_STEP = 3;

/** Browse people who can do a job: by type, by price, and by how close they are. */
export default function ServicesPage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const language = params.get('language') ?? '';
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? (params.get('lat') ? 'nearest' : 'top');
  const lat = params.get('lat') ? Number(params.get('lat')) : undefined;
  const lng = params.get('lng') ? Number(params.get('lng')) : undefined;
  const [cats, setCats] = useState<ServiceCategory[]>([]);
  const [shownRows, setShownRows] = useState(ROWS_STEP);
  const [cities, setCities] = useState<string[]>([]);
  const [cityState, setCityState] = useState<'loading' | 'ready'>('loading');
  const rowsEnd = useRef<HTMLDivElement>(null);
  const browse = !(category || language || q || lat != null || lng != null);
  const [items, setItems] = useState<Card[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [text, setText] = useState(q);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState('');
  const [retry, setRetry] = useState(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  const inFlight = useRef(false);

  useEffect(() => {
    marketApi
      .categories()
      .then(setCats)
      .catch(() => setCategoryError('Categories could not be loaded. You can still search for a service.'));
  }, []);
  useEffect(() => setText(q), [q]);
  // Top cities = the cities with the most providers among the best-rated services.
  useEffect(() => {
    let live = true;
    marketApi
      .search({ sort: 'top', page: 1, limit: 60 })
      .then((r) => {
        if (!live) return;
        const counts = new Map<string, number>();
        r.data.forEach((s) => {
          const city = s.city?.trim();
          if (city) counts.set(city, (counts.get(city) ?? 0) + 1);
        });
        setCities([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([city]) => city));
      })
      .catch(() => {})
      .finally(() => live && setCityState('ready'));
    return () => {
      live = false;
    };
  }, []);
  const searchPage = useCallback(
    (page: number) =>
      marketApi.search({
        category: category || undefined,
        language: language || undefined,
        q: q || undefined,
        lat,
        lng,
        radius_km: 30,
        sort,
        page,
        limit: PAGE_SIZE,
      }),
    [category, language, q, lat, lng, sort],
  );
  useEffect(() => {
    if (browse) {
      requestId.current++;
      inFlight.current = false;
      return;
    }
    const id = ++requestId.current;
    inFlight.current = true;
    setItems(null);
    setError('');
    setPage(0);
    setHasMore(false);
    setLoadingMore(false);
    setMoreError('');
    searchPage(1)
      .then((r) => {
        if (id === requestId.current) {
          setItems(r.data);
          setTotal(r.total);
          setPage(r.page);
          setHasMore(r.data.length > 0 && r.page * r.limit < r.total);
        }
      })
      .catch((e) => {
        if (id === requestId.current) setError(e instanceof Error ? e.message : 'Could not load services.');
      })
      .finally(() => {
        if (id === requestId.current) inFlight.current = false;
      });
    return () => {
      requestId.current++;
    };
  }, [searchPage, retry, browse]);

  const loadMore = useCallback(() => {
    if (inFlight.current || !hasMore) return;
    const id = requestId.current;
    inFlight.current = true;
    setLoadingMore(true);
    setMoreError('');
    searchPage(page + 1)
      .then((r) => {
        if (id !== requestId.current) return;
        setItems((previous) => {
          const existing = new Set((previous ?? []).map((item) => item.id));
          return [...(previous ?? []), ...r.data.filter((item) => !existing.has(item.id))];
        });
        setTotal(r.total);
        setPage(r.page);
        setHasMore(r.data.length > 0 && r.page * r.limit < r.total);
      })
      .catch((e) => {
        if (id === requestId.current) setMoreError(e instanceof Error ? e.message : 'Could not load more services.');
      })
      .finally(() => {
        if (id === requestId.current) {
          inFlight.current = false;
          setLoadingMore(false);
        }
      });
  }, [hasMore, page, searchPage]);

  useEffect(() => {
    if (!sentinel.current || !hasMore || loadingMore || moreError || typeof IntersectionObserver === 'undefined')
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { rootMargin: '200px' },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, moreError, loadMore, items]);

  useEffect(() => {
    if (!browse || shownRows >= cities.length || !rowsEnd.current || typeof IntersectionObserver === 'undefined')
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShownRows((n) => n + ROWS_STEP);
      },
      { rootMargin: '300px' },
    );
    observer.observe(rowsEnd.current);
    return () => observer.disconnect();
  }, [browse, shownRows, cities.length]);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const nearMe = () => {
    setLocationError('');
    if (lat != null && lng != null) {
      set({ lat: null, lng: null, sort: sort === 'nearest' ? null : sort });
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        set({ lat: p.coords.latitude.toFixed(4), lng: p.coords.longitude.toFixed(4), sort: 'nearest' });
      },
      () => {
        setLocating(false);
        setLocationError('Could not find your location. Check your browser permissions and try again.');
      },
      { timeout: 8000 },
    );
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    set({ q: text.trim() || null });
  };
  const mapLink = useMemo(
    () =>
      `/map?kinds=services${category ? `&category=${encodeURIComponent(category)}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
    [category, q],
  );
  const hasFilters = Boolean(category || language || q || lat != null || lng != null);
  const clearFilters = () => {
    setText('');
    setLocationError('');
    set({ category: null, language: null, q: null, lat: null, lng: null, sort: null });
  };

  return (
    <div className="page svc">
      <Seo
        title="Hire a local pro"
        description="Photographers, plumbers, cleaners, DJs and more near you. Request a time, agree a price and pay safely through Lotnis."
        path="/services"
      />
      <section id="browse-services" className="svc-browse" aria-labelledby="svc-browse-title">
        <div className="svc-section-heading">
          <div>
            <span className="svc-overline">LOTNIS SERVICES</span>
            <h1 id="svc-browse-title">Find the right help, right here.</h1>
            <p>Discover local professionals for everyday tasks and special moments.</p>
          </div>
          <Link className="svc-offer-link" to="/host/services/new">
            Offer your service <ArrowRight size={16} />
          </Link>
        </div>
        <form className="svc-search" role="search" onSubmit={submit}>
          <Search size={20} aria-hidden="true" />
          <label className="svc-search-field">
            <span>What do you need?</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search a service or city"
              aria-label="Search services or city"
            />
          </label>
          <button
            type="button"
            className={`svc-location${lat != null && lng != null ? ' is-active' : ''}`}
            onClick={nearMe}
            disabled={locating}
            aria-pressed={lat != null && lng != null}
          >
            <LocateFixed size={16} />{' '}
            {locating ? 'Finding you…' : lat != null && lng != null ? 'Near you · Clear' : 'Near me'}
          </button>
          <button className="button button-primary svc-search-button">
            <Search size={16} /> Search
          </button>
        </form>
        {locationError && (
          <p className="svc-inline-error" role="alert">
            {locationError}
          </p>
        )}
        <div className="svc-categories">
          <PillTabs
            role="group"
            label="Filter by service category"
            className="svc-tabs"
            value={category}
            onChange={(v) => set({ category: v || null })}
            tabs={[
              { key: '', label: 'All services', icon: <Sparkles size={17} strokeWidth={1.9} /> },
              ...cats.map((c) => ({
                key: c.slug,
                label: c.name,
                icon: <span aria-hidden="true">{emojiFor(c.icon)}</span>,
              })),
            ]}
          />
          {categoryError && (
            <p className="svc-inline-error" role="alert">
              {categoryError}
            </p>
          )}
        </div>

        <div className="svc-bar">
          {!browse && (
            <div className="svc-results-title" aria-live="polite">
              <strong>
                {error
                  ? 'Services unavailable'
                  : items
                    ? `${total} service${total === 1 ? '' : 's'} found`
                    : 'Finding services…'}
              </strong>
            </div>
          )}
          <div className="svc-filters">
            <label className="svc-sort">
              <Languages size={15} /> <span className="svc-sort-label">Language</span>
              <select value={language} onChange={(e) => set({ language: e.target.value || null })}>
                <option value="">Any language</option>
                <optgroup label="Ghanaian languages">
                  {LANGUAGES.filter((l) => l.group === 'ghanaian').map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="International">
                  {LANGUAGES.filter((l) => l.group === 'international').map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label className="svc-sort">
              <SlidersHorizontal size={15} /> <span className="svc-sort-label">Sort</span>
              <select value={sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.filter((s) => lat != null || s.key !== 'nearest').map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <Link className="svc-map-link" to={mapLink}>
              <MapIcon size={16} /> Map view
            </Link>
          </div>
        </div>

        {browse ? (
          <>
            {cities.slice(0, shownRows).map((c) => (
              <CityRow key={c} city={c} />
            ))}
            {!cities.length && cityState === 'ready' && (
              <EmptyState
                action={
                  <Link className="button button-secondary" to="/host/services/new">
                    Be the first to offer it
                  </Link>
                }
              >
                No services yet.
              </EmptyState>
            )}
            {shownRows < cities.length && <div ref={rowsEnd} className="svc-rows-end" aria-hidden="true" />}
          </>
        ) : error ? (
          <>
            <ErrorState>{error}</ErrorState>
            <button className="button button-secondary" type="button" onClick={() => setRetry((n) => n + 1)}>
              Try again
            </button>
          </>
        ) : !items ? (
          <div className="svc-grid">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="ex-skel" style={{ height: 280, borderRadius: 18 }} />
            ))}
          </div>
        ) : items.length ? (
          <>
            <div className="svc-grid">
              {items.map((s) => (
                <ServiceCard key={s.id} s={s} />
              ))}
            </div>
            {hasMore && (
              <div className="svc-load-more" ref={sentinel}>
                {moreError && (
                  <p className="svc-inline-error" role="alert">
                    {moreError}
                  </p>
                )}
                <button type="button" className="button button-secondary" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading more services…' : moreError ? 'Try again' : 'Load more services'}
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            action={
              hasFilters ? (
                <button type="button" className="button button-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <Link className="button button-secondary" to="/host/services/new">
                  Be the first to offer it
                </Link>
              )
            }
          >
            No services found. Try another search or clear your filters.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
