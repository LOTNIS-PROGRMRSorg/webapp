import { Link } from 'react-router-dom';
import { IMAGES } from './homeShared';

const TILES = [
  { to: '/explore', name: 'Spaces', line: 'Homes, rooms, offices and venues', image: 'categories/spaces' },
  { to: '/events', name: 'Events', line: 'Concerts, parties and awards nights', image: 'categories/events' },
  { to: '/experiences', name: 'Experiences', line: 'Tours, classes and tastings', image: 'hero-carousel/hero-market' },
  { to: '/services', name: 'Services', line: 'Skilled people, prices agreed first', image: 'categories/service' },
  { to: '/food', name: 'Food', line: 'Coming soon', image: 'categories/food' },
];

/** Everything Lotnis does, side by side. The one you point at opens up a little. */
export function Lines() {
  return (
    <section className="home-wrap lines reveal" aria-labelledby="lines-title">
      <header className="home-head">
        <h2 id="lines-title">What brings you here?</h2>
      </header>
      <div className="lines-row">
        {TILES.map((t) => (
          <Link key={t.to} to={t.to} className="line-tile">
            <img src={`${IMAGES}/${t.image}.webp`} alt="" loading="lazy" decoding="async" />
            <span>
              <b>{t.name}</b>
              <small>{t.line}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
