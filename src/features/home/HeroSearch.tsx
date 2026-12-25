import { FormEvent, useState } from 'react';
import { Search } from 'lucide-react';
import * as m from 'motion/react-m';
import { useNavigate } from 'react-router-dom';
import { T } from '@/components/motion';
import { EXPERIENCE_THEMES } from '@/lib/experiences';
import { LINES, type LineKey } from '@/lib/lines';
import { PERIODS, type Period, SPACE_TYPES } from './homeShared';

type HeroLine = Exclude<LineKey, 'food'>;
const TABS = (['spaces', 'events', 'experiences', 'services'] as HeroLine[]).filter(
  (key) => LINES.find((l) => l.key === key)?.status === 'live',
);
const label = (key: HeroLine) => LINES.find((l) => l.key === key)!.label;

/** One search, three questions. The fields change with the line; the button never moves. */
export function HeroSearch({ line, onLine }: { line: HeroLine; onLine: (line: HeroLine) => void }) {
  const navigate = useNavigate();
  const [where, setWhere] = useState('');
  const [what, setWhat] = useState('');
  const [period, setPeriod] = useState<Period | ''>('');
  const [space, setSpace] = useState('');
  const [theme, setTheme] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const place = where.trim();
    const text = what.trim();
    if (line === 'spaces') {
      if (place) params.set('query', place);
      if (period) params.set('pricingPeriod', period);
      if (space) params.set('subType', space);
    } else if (line === 'events') {
      // The text is what they're after; the place narrows it to a city.
      if (text || place) params.set('query', text || place);
      if (text && place) params.set('city', place);
    } else if (line === 'experiences') {
      if (theme) params.set('theme', theme);
      if (place) params.set('city', place);
    } else if (text || place) {
      params.set('q', [text, place].filter(Boolean).join(' '));
    }
    const path = line === 'spaces' ? '/explore' : `/${line}`;
    navigate(params.size ? `${path}?${params}` : path);
  };

  return (
    <div className="hsearch">
      <div className="hsearch-tabs" role="tablist" aria-label="What are you looking for?">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`hs-tab-${key}`}
            aria-selected={line === key}
            aria-controls="hs-panel"
            onClick={() => onLine(key)}
          >
            {label(key)}
            {line === key && <m.i layoutId="hsearch-line" transition={T.base} />}
          </button>
        ))}
      </div>
      <form className="hsearch-form" role="search" id="hs-panel" onSubmit={submit}>
        {line === 'spaces' ? (
          <>
            <label className="hsearch-field grow">
              <span>Where</span>
              <input
                value={where}
                onChange={(e) => setWhere(e.target.value)}
                placeholder="City, area or name"
                autoComplete="off"
              />
            </label>
            <label className="hsearch-field">
              <span>Type</span>
              <select value={space} onChange={(e) => setSpace(e.target.value)}>
                <option value="">Any space</option>
                {SPACE_TYPES.map(({ slug, label }) => (
                  <option key={slug} value={slug}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="hsearch-field">
              <span>Rent by</span>
              <select value={period} onChange={(e) => setPeriod(e.target.value as Period | '')}>
                <option value="">Any length</option>
                {PERIODS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : line === 'experiences' ? (
          <>
            <label className="hsearch-field grow">
              <span>What</span>
              <select value={theme} onChange={(e) => setTheme(e.target.value)}>
                <option value="">Anything</option>
                {EXPERIENCE_THEMES.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="hsearch-field">
              <span>Where</span>
              <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Any city" />
            </label>
          </>
        ) : (
          <>
            <label className="hsearch-field grow">
              <span>{line === 'events' ? 'What' : 'What do you need'}</span>
              <input
                value={what}
                onChange={(e) => setWhat(e.target.value)}
                placeholder={line === 'events' ? 'Artist, event or venue' : 'Plumber, photographer, DJ'}
                autoComplete="off"
              />
            </label>
            <label className="hsearch-field">
              <span>Where</span>
              <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Any city" />
            </label>
          </>
        )}
        <button className="hsearch-go" type="submit">
          <Search size={19} aria-hidden="true" /> Search
        </button>
      </form>
    </div>
  );
}
