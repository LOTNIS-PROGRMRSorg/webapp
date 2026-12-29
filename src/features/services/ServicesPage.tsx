import { LocateFixed, Map as MapIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ServiceCard } from '@/components/cards';
import { PillTabs } from '@/components/tabs';
import { CityRow } from './CityRow';
import { ActiveFilters, CardSkeletons, FilterChoice, ListSearch } from '@/components/listing';
import { CategoryIcon } from '@/components/maps/CategoryIcon';
import { Modal, ModalCloseButton } from '@/components/modals';
import { hirePage, SECTIONS } from '@/lib/seo/pages.js';
import { breadcrumbLd, Seo } from '@/lib/seo/seo';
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
const languagesIn = (group: string) =>
  LANGUAGES.filter((l) => l.group === group).map((l) => ({ key: l.name, label: l.name }));
const ROWS_STEP = 3;

/** Browse people who can do a job: by type, by price, and by how close they are. */
export default function ServicesPage() {
  const [params, setParams] = useSearchParams();
  const { category: trade } = useParams(); // /hire/:category
  const navigate = useNavigate();
  const category = trade ?? params.get('category') ?? '';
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
  const [filtersOpen, setFiltersOpen] = useState(false);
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
    if (!('category' in patch)) return setParams(next, { replace: true });
    // Each trade has its own address, so it can be shared and found.
    next.delete('category');
    const path = patch.category ? `/hire/${patch.category}` : '/services';
    navigate(`${path}${next.size ? `?${next}` : ''}`, { replace: true });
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
  const mapLink = useMemo(
    () =>
      `/map?kinds=services${category ? `&category=${encodeURIComponent(category)}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
    [category, q],
  );
  const clearFilters = () => {
    setText('');
    setLocationError('');
    set({ category: null, language: null, q: null, lat: null, lng: null, sort: null });
  };

  const near = lat != null && lng != null;
  const categoryName = cats.find((c) => c.slug === category)?.name;
  const hire = category ? hirePage({ slug: category, name: categoryName }) : null;
  const seo = hire ?? { ...SECTIONS['/services'], path: '/services' };
  const chips = [
    ...(q ? [{ label: `“${q}”`, clear: () => set({ q: null }) }] : []),
    ...(near ? [{ label: 'Near you', clear: nearMe }] : []),
    ...(language ? [{ label: `Speaks ${language}`, clear: () => set({ language: null }) }] : []),
  ];

  return (
    <div className="page list-page">
      <Seo
        title={seo.title}
        description={seo.description}
        path={seo.path}
        noindex={Boolean(q || language || near || (category && items && !total))}
        follow
        jsonLd={
          hire && categoryName
            ? [
                breadcrumbLd([
                  { name: 'Home', path: '/' },
                  { name: 'Services', path: '/services' },
                  { name: categoryName, path: hire.path },
                ]),
              ]
            : []
        }
      />
      <h1>{categoryName ? seo.h1 : SECTIONS['/services'].h1}</h1>
      <ListSearch
        value={text}
        onChange={setText}
        onSubmit={(v) => set({ q: v || null })}
        placeholder="Service or city"
        label="Search services or city"
        onFilters={() => setFiltersOpen(true)}
        filterCount={language ? 1 : 0}
        action={
          <button type="button" className="ls-near" onClick={nearMe} disabled={locating} aria-pressed={near}>
            <LocateFixed size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>{locating ? 'Finding you…' : 'Near me'}</span>
          </button>
        }
      />
      {(locationError || categoryError) && (
        <p className="list-note" role="alert">
          {locationError || categoryError}
        </p>
      )}
      {cats.length > 0 && (
        <PillTabs
          role="group"
          label="Filter by service category"
          className="list-tabs"
          value={category}
          onChange={(v) => set({ category: v || null })}
          tabs={[
            { key: '', label: 'All services' },
            ...cats.map((c) => ({ key: c.slug, label: c.name, icon: <CategoryIcon icon={c.icon} /> })),
          ]}
        />
      )}

      {!browse && (
        <>
          <div className="list-bar">
            <strong aria-live="polite">
              {error
                ? 'Services unavailable'
                : items
                  ? `${total} service${total === 1 ? '' : 's'}`
                  : 'Finding services…'}
            </strong>
            <div className="svc-tools">
              <Link className="list-link" to={mapLink}>
                <MapIcon size={16} strokeWidth={1.8} aria-hidden="true" /> Map
              </Link>
              <label className="svc-sort">
                Sort
                <select value={sort} onChange={(e) => set({ sort: e.target.value })}>
                  {SORTS.filter((s) => near || s.key !== 'nearest').map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <ActiveFilters items={chips} onClear={clearFilters} />
        </>
      )}

      {browse ? (
        <div className="list-rails">
          {cityState === 'loading' && (
            <div className="svc-grid">
              <CardSkeletons count={6} />
            </div>
          )}
          {cities.slice(0, shownRows).map((c) => (
            <CityRow key={c} city={c} />
          ))}
          {!cities.length && cityState === 'ready' && (
            <div className="list-empty">
              <h2>No services just yet</h2>
              <p>New people join all the time. Yours could be the first here.</p>
            </div>
          )}
          {shownRows < cities.length && <div ref={rowsEnd} style={{ height: 1 }} aria-hidden="true" />}
        </div>
      ) : error ? (
        <div className="list-empty" role="alert">
          <h2>We couldn’t load services</h2>
          <p>This is usually a brief connection problem.</p>
          <button className="button button-primary" type="button" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : !items ? (
        <div className="svc-grid" aria-busy="true">
          <CardSkeletons />
        </div>
      ) : items.length ? (
        <>
          <div className="svc-grid">
            {items.map((s) => (
              <ServiceCard key={s.id} s={s} />
            ))}
          </div>
          {hasMore && (
            <div className="list-more" ref={sentinel}>
              {moreError && (
                <p className="list-note" role="alert">
                  {moreError}
                </p>
              )}
              <button type="button" className="button button-secondary" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : moreError ? 'Try again' : 'Show more'}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="list-empty">
          <h2>Nobody matches yet</h2>
          <p>Try another word, a nearby city or a wider category.</p>
          <button type="button" className="button button-secondary" onClick={clearFilters}>
            See all services
          </button>
        </div>
      )}

      {cats.length > 0 && (
        <nav className="svc-trades" aria-labelledby="svc-trades-title">
          <h2 id="svc-trades-title">Browse by service</h2>
          <ul>
            {cats.map((c) => (
              <li key={c.slug}>
                <Link to={`/hire/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section className="list-host">
        <div>
          <h2>Good at something?</h2>
          <p>Set your hours and your price. You’re paid once the job is done.</p>
        </div>
        <Link className="button button-secondary" to="/host/services/new">
          Offer your service
        </Link>
      </section>

      {filtersOpen && (
        <Modal
          title="Filters"
          variant="drawer"
          onClose={() => setFiltersOpen(false)}
          footer={
            <>
              <button type="button" className="button button-quiet" onClick={() => set({ language: null })}>
                Clear all
              </button>
              <ModalCloseButton onClose={() => setFiltersOpen(false)} className="button button-primary">
                {browse || (!items && !error)
                  ? 'Done'
                  : total
                    ? `Show ${total} service${total === 1 ? '' : 's'}`
                    : 'No services match'}
              </ModalCloseButton>
            </>
          }
        >
          <FilterChoice
            title="Ghanaian languages"
            options={[{ key: '', label: 'Any language' }, ...languagesIn('ghanaian')]}
            value={language}
            onChange={(v) => set({ language: v || null })}
          />
          <FilterChoice
            title="Other languages"
            options={languagesIn('international')}
            value={language}
            onChange={(v) => set({ language: v || null })}
          />
        </Modal>
      )}
    </div>
  );
}
