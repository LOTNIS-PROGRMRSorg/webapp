import { Link } from 'react-router-dom';
import { IMAGES } from './homeShared';

/** Food is not live, so this says so and leads to the page that explains it. */
export function FoodSoon() {
  return (
    <section className="home-wrap reveal" aria-labelledby="food-title">
      <div className="food-soon">
        <img src={`${IMAGES}/categories/food.webp`} alt="" loading="lazy" decoding="async" />
        <div>
          <h2 id="food-title">Food is next.</h2>
          <p>Home cooks, caterers and good places to eat, ordered the same way you book everything else on Lotnis.</p>
          <Link className="button button-lg" to="/food">
            See what’s coming
          </Link>
        </div>
      </div>
    </section>
  );
}
