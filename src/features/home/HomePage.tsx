import '@/features/home/home.css';
import { useMemo } from 'react';
import { ArrowRight, CalendarCheck2, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReveal } from '@/features/stays/bookingUi';
import { primaryImage } from '@/lib/format';
import type { Property } from '@/types';
import { DEFAULT_DESCRIPTION, organizationLd, Seo, websiteLd } from '@/lib/seo/seo';
import { useHomeEvents, useHomeStays } from './homeShared';
import { Hero } from './Hero';
import { HeroSearch } from './HeroSearch';
import { LinesGrid, Providers } from './LinesGrid';
import { StayRail } from './StayRail';
import { EventRail } from './EventRail';
import { ServiceRail } from './ServiceRail';

/** Two rows of spaces: the first half of the list, then the rest. */
function splitStays(stays: Property[]) {
  if (stays.length < 8) return [stays];
  const mid = Math.ceil(stays.length / 2);
  return [stays.slice(0, mid), stays.slice(mid)];
}

export function HomePage() {
  const { stays, source, loading } = useHomeStays();
  const stayRows = useMemo(() => splitStays(stays), [stays]);
  const rowTitles = [
    source === 'featured' ? 'Featured spaces to rent' : 'New spaces to rent',
    'More spaces to explore',
  ];
  const { events, loading: eventsLoading } = useHomeEvents();
  const heroStay = source === 'featured' ? stays.find((stay) => primaryImage(stay)) : undefined;
  useReveal(loading || eventsLoading);
  return (
    <div className="lp">
      <Seo
        title="Rent spaces and buy event tickets in Ghana"
        description={DEFAULT_DESCRIPTION}
        path="/"
        jsonLd={[organizationLd(), websiteLd()]}
      />
      <Hero heroStay={heroStay} />
      <HeroSearch />
      {loading && <StayRail stays={[]} title="Spaces to rent" to="/explore" loading />}
      {!loading &&
        stayRows.map(
          (list, i) =>
            list.length > 0 && <StayRail key={i} stays={list} title={rowTitles[i]} to="/explore" loading={false} />,
        )}
      {(eventsLoading || events.length > 0) && <EventRail events={events} loading={eventsLoading} />}
      <ServiceRail />
      <LinesGrid />
      <Providers />
      <section className="lp-how-home lp-container reveal" aria-labelledby="lp-how-home-title">
        <div className="lp-how-home-intro">
          <span className="lp-eyebrow">Simple by design</span>
          <h2 id="lp-how-home-title">How Lotnis works.</h2>
          <p>Rent a space, go to an event, hire a local pro, or share what you offer. One account for it all.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ['🏠 Spaces', '/explore'],
              ['🎟️ Events', '/events'],
              ['🛠️ Services', '/services'],
              ['🍲 Food · soon', '/food'],
            ].map(([label, to]) => (
              <Link
                key={to}
                to={to}
                className="rounded-full border border-(--lp-line) px-3.5 py-2 text-sm font-semibold text-(--lp-text) no-underline hover:border-(--lp-text)"
              >
                {label}
              </Link>
            ))}
          </div>
          <Link className="lp-text-link" to="/how-it-works">
            See the full guide <ArrowRight size={15} />
          </Link>
        </div>
        <ol className="lp-how-home-steps">
          <li>
            <span className="lp-how-home-icon">
              <Search size={20} />
            </span>
            <div>
              <span className="lp-how-home-number">01</span>
              <h3>Discover</h3>
              <p>Browse trusted spaces, events and local service providers in the places you care about.</p>
            </div>
          </li>
          <li>
            <span className="lp-how-home-icon">
              <CalendarCheck2 size={20} />
            </span>
            <div>
              <span className="lp-how-home-number">02</span>
              <h3>Book or connect</h3>
              <p>Book a space, buy tickets, or send a service request. Prices, availability and providers are clear.</p>
            </div>
          </li>
          <li>
            <span className="lp-how-home-icon">
              <ShieldCheck size={20} />
            </span>
            <div>
              <span className="lp-how-home-number">03</span>
              <h3>Enjoy with confidence</h3>
              <p>Pay securely with straightforward policies and support when you need it.</p>
            </div>
          </li>
        </ol>
      </section>
      <section className="lp-final-cta lp-container reveal" aria-labelledby="lp-final-cta-title">
        <div className="lp-final-cta-copy">
          <span className="lp-eyebrow">Make your next move</span>
          <h2 id="lp-final-cta-title">Find your place in Ghana.</h2>
          <p>
            Looking for a space, planning an event, or offering something people need? Lotnis gives you one trusted
            place to start.
          </p>
          <div className="lp-final-cta-actions">
            <Link className="lp-btn lp-btn-light" to="/explore">
              Find a space <ArrowRight size={17} />
            </Link>
            <Link className="lp-btn lp-btn-ghost" to="/host">
              Become a host
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
