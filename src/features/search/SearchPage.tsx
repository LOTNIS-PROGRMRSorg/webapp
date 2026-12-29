import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EventCard } from '@/components/cards/EventCard';
import { PropertyCard } from '@/components/cards/ListingCard';
import { ServiceCard } from '@/components/cards/ServiceCard';
import { ListSearch } from '@/components/listing';
import { Rail, RailSkeleton } from '@/components/rail/Rail';
import { SECTIONS } from '@/lib/seo/pages.js';
import { Seo } from '@/lib/seo/seo';
import { searchAll, type SearchResults } from './searchAll';
import './search.css';

const LINES = [
  { to: '/explore', label: 'Spaces', text: 'Rooms, homes, offices and venues' },
  { to: '/events', label: 'Events', text: 'Concerts, parties and awards nights' },
  { to: '/experiences', label: 'Experiences', text: 'Tours, classes, tastings and shows' },
  { to: '/services', label: 'Services', text: 'Photographers, plumbers, cleaners and more' },
];

const BrowseLines = () => (
  <nav className="srch-lines" aria-label="Browse by section">
    {LINES.map((l) => (
      <Link key={l.to} to={l.to}>
        <span>
          <b>{l.label}</b>
          <small>{l.text}</small>
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    ))}
  </nav>
);

const listed = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');

/** One search across spaces, events, experiences and services. */
export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') || '').trim();
  const [text, setText] = useState(query);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => setText(query), [query]);
  useEffect(() => {
    setResults(null);
    if (!query) return;
    let live = true;
    searchAll(query).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [query, attempt]);

  const search = (value: string) => setParams(value ? { q: value } : {});
  const retry = () => setAttempt((n) => n + 1);
  const q = encodeURIComponent(query);
  const found = results
    ? results.spaces.length + results.events.length + results.experiences.length + results.services.length
    : 0;
  const status = !query || !results ? '' : found ? `Results for ${query}` : `Nothing found for ${query}`;

  return (
    <div className="page list-page">
      <Seo
        title={query ? `Search: ${query}` : SECTIONS['/search'].title}
        description={SECTIONS['/search'].description}
        path="/search"
        noindex={Boolean(query)}
        follow
      />
      <h1>{query ? `Results for “${query}”` : 'Search everything'}</h1>
      <ListSearch
        value={text}
        onChange={setText}
        onSubmit={search}
        placeholder="Hotel, concert, tour, plumber"
        label="Search spaces, events, experiences and services"
      />
      <p className="sr-only" role="status">
        {status}
      </p>

      {!query ? (
        <BrowseLines />
      ) : !results ? (
        <div className="list-rails" aria-busy="true">
          {['Spaces', 'Events', 'Services'].map((title) => (
            <Rail key={title} title={title} busy>
              <RailSkeleton />
            </Rail>
          ))}
        </div>
      ) : (
        <>
          {found > 0 && (
            <div className="list-rails">
              {results.spaces.length > 0 && (
                <Rail title="Spaces" to={`/explore?query=${q}`}>
                  {results.spaces.map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </Rail>
              )}
              {results.events.length > 0 && (
                <Rail title="Events" to={`/events?query=${q}`}>
                  {results.events.map((ev) => (
                    <EventCard key={ev.id} ev={ev} />
                  ))}
                </Rail>
              )}
              {results.experiences.length > 0 && (
                <Rail title="Experiences" to={results.theme ? `/experiences?theme=${results.theme}` : undefined}>
                  {results.experiences.map((x) =>
                    x.kind === 'event' ? <EventCard key={x.id} ev={x.ev} /> : <ServiceCard key={x.id} s={x.s} />,
                  )}
                </Rail>
              )}
              {results.services.length > 0 && (
                <Rail title="Services" to={`/services?q=${q}`}>
                  {results.services.map((s) => (
                    <ServiceCard key={s.id} s={s} />
                  ))}
                </Rail>
              )}
            </div>
          )}
          {results.failed.length > 0 ? (
            <div className="list-empty" role="alert">
              <h2>We couldn’t search {listed(results.failed)}</h2>
              <p>This is usually a brief connection problem.</p>
              <button type="button" className="button button-primary" onClick={retry}>
                Try again
              </button>
            </div>
          ) : (
            !found && (
              <>
                <div className="list-empty">
                  <h2>Nothing matches yet</h2>
                  <p>Try fewer words, another spelling or a nearby city. Or browse a section below.</p>
                </div>
                <BrowseLines />
              </>
            )
          )}
        </>
      )}
    </div>
  );
}
