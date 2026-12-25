import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExperienceCard } from '@/components/cards';
import { ActiveFilters, CardSkeletons } from '@/components/listing';
import { Rail } from '@/components/rail';
import { PillTabs } from '@/components/tabs';
import { eventApi } from '@/lib/api/events';
import { EXPERIENCE_THEMES, type Experience, type ExperienceTheme, loadTheme } from '@/lib/experiences';
import { lineByKey } from '@/lib/lines';
import { Seo } from '@/lib/seo/seo';
import '@/features/services/services.css';

type Outcome = 'some' | 'none' | 'failed';

/** One theme as a row. It only fetches once it nears the screen, and leaves no gap when there is nothing in it. */
function ThemeRow({
  theme,
  city,
  onSettled,
}: {
  theme: ExperienceTheme;
  city: string;
  onSettled: (key: string, outcome: Outcome) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [items, setItems] = useState<Experience[] | null>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === 'undefined') return setNear(true);
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '400px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [near]);
  useEffect(() => {
    if (!near) return;
    let live = true;
    loadTheme(theme, { city })
      .then((found) => {
        if (!live) return;
        setItems(found);
        onSettled(theme.key, found.length ? 'some' : 'none');
      })
      .catch(() => {
        if (!live) return;
        setItems([]);
        onSettled(theme.key, 'failed');
      });
    return () => {
      live = false;
    };
  }, [near, theme, city, onSettled]);

  if (items && !items.length) return null;
  const to = `/experiences?theme=${theme.key}${city ? `&city=${encodeURIComponent(city)}` : ''}`;
  return (
    <div ref={host}>
      <Rail title={theme.label} to={to} busy={!items}>
        {items ? items.map((item) => <ExperienceCard key={item.id} item={item} />) : <CardSkeletons count={6} />}
      </Rail>
    </div>
  );
}

/** One theme on its own, as a full page of cards. */
function ThemeGrid({ theme, city, onRetry }: { theme: ExperienceTheme; city: string; onRetry: () => void }) {
  const [items, setItems] = useState<Experience[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadTheme(theme, { city, limit: 36 })
      .then((found) => live && setItems(found))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [theme, city]);
  if (failed) return <Problem onRetry={onRetry} />;
  if (items && !items.length) return <Nothing />;
  return (
    <div className="ev-grid exp-grid" aria-busy={!items}>
      {items ? items.map((item) => <ExperienceCard key={item.id} item={item} />) : <CardSkeletons count={12} />}
    </div>
  );
}

const Problem = ({ onRetry }: { onRetry: () => void }) => (
  <div className="list-empty" role="alert">
    <h2>We couldn’t load experiences</h2>
    <p>This is usually a brief connection problem.</p>
    <button type="button" className="button button-primary" onClick={onRetry}>
      Try again
    </button>
  </div>
);
const Nothing = () => (
  <div className="list-empty">
    <h2>Nothing here just yet</h2>
    <p>New dates and guides are added all the time. Try another theme or city.</p>
  </div>
);

/** Things to do: tours, classes, tastings and shows, whether they have a date or are arranged with a guide. */
export function ExperiencesPage() {
  const [params, setParams] = useSearchParams();
  const theme = EXPERIENCE_THEMES.find((t) => t.key === params.get('theme'));
  const city = params.get('city') || '';
  const [cities, setCities] = useState<string[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    eventApi
      .cities()
      .then((list) => setCities(list.map((c) => c.city)))
      .catch(() => {});
  }, []);
  useEffect(() => setOutcomes({}), [city, attempt]);
  const settled = useCallback(
    (key: string, outcome: Outcome) => setOutcomes((prev) => ({ ...prev, [key]: outcome })),
    [],
  );
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch))
      if (value) next.set(key, value);
      else next.delete(key);
    setParams(next, { replace: true });
  };
  const retry = () => setAttempt((n) => n + 1);
  const results = Object.values(outcomes);
  const done = results.length === EXPERIENCE_THEMES.length && !results.includes('some');
  const { seo } = lineByKey('experiences');
  const options = city && !cities.includes(city) ? [city, ...cities] : cities;

  return (
    <div className="page list-page">
      <Seo title={seo.title} description={seo.description} path="/experiences" />
      <div className="exp-head">
        <h1>{[theme?.label ?? 'Experiences', city && `in ${city}`].filter(Boolean).join(' ')}</h1>
        {options.length > 0 && (
          <label className="svc-sort">
            City
            <select value={city} onChange={(e) => set({ city: e.target.value })}>
              <option value="">Everywhere</option>
              {options.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <PillTabs
        role="group"
        label="Browse experiences by theme"
        className="list-tabs"
        value={theme?.key ?? ''}
        onChange={(v) => set({ theme: v })}
        tabs={[{ key: '', label: 'All' }, ...EXPERIENCE_THEMES.map((t) => ({ key: t.key, label: t.label }))]}
      />
      <ActiveFilters
        items={city ? [{ label: city, clear: () => set({ city: '' }) }] : []}
        onClear={() => set({ city: '' })}
      />
      {theme ? (
        <ThemeGrid key={`${theme.key}:${city}:${attempt}`} theme={theme} city={city} onRetry={retry} />
      ) : done ? (
        results.every((r) => r === 'failed') ? (
          <Problem onRetry={retry} />
        ) : (
          <Nothing />
        )
      ) : (
        <div className="list-rails">
          {EXPERIENCE_THEMES.map((t) => (
            <ThemeRow key={`${t.key}:${city}:${attempt}`} theme={t} city={city} onSettled={settled} />
          ))}
        </div>
      )}
      <section className="list-host">
        <div>
          <h2>Know something worth sharing?</h2>
          <p>
            Set a date and sell tickets as an event, or list it as a service and let guests ask for a time that suits
            them.
          </p>
        </div>
        <Link className="button button-secondary" to="/host/listings">
          Lead an experience
        </Link>
      </section>
    </div>
  );
}
