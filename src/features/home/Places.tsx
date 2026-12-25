import { Link } from 'react-router-dom';
import { IMAGES } from './homeShared';

const PLACES = [
  { name: 'Cape Coast', to: '/in/cape-coast', image: 'place-cape-coast', line: 'Guesthouses by the water' },
  { name: 'Accra', to: '/in/accra', image: 'place-accra', line: 'Apartments, studios, offices' },
  { name: 'Aburi', to: '/in/aburi', image: 'place-aburi', line: 'Cool hills, an hour from the city' },
  { name: 'Kumasi', to: '/in/kumasi', image: 'place-kumasi', line: 'Family homes and long lets' },
];

/** An editorial spread of places, not a grid of equal tiles: the photographs set the rhythm. */
export function Places() {
  return (
    <section className="home-wrap places" aria-labelledby="places-title">
      <header className="home-head reveal">
        <h2 id="places-title">Start with a place</h2>
      </header>
      <div className="places-spread">
        {PLACES.map((p) => (
          <Link key={p.name} to={p.to} className="place reveal">
            <span className="place-photo">
              <img src={`${IMAGES}/${p.image}.webp`} alt="" loading="lazy" decoding="async" />
            </span>
            <h3>{p.name}</h3>
            <p>{p.line}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
