import '@/features/home/home.css';
import { useReveal } from '@/features/stays/bookingUi';
import { DEFAULT_DESCRIPTION, organizationLd, Seo, websiteLd } from '@/lib/seo/seo';
import { EventsFeature } from './EventsFeature';
import { ExperienceRail } from './ExperienceRail';
import { FoodSoon } from './FoodSoon';
import { Hero } from './Hero';
import { HostInvite } from './HostInvite';
import { useHomeEvents, useHomeExperiences, useHomeStays } from './homeShared';
import { Lines } from './Lines';
import { Places } from './Places';
import { ServiceRail } from './ServiceRail';
import { StayRail } from './StayRail';

const PROMISES = [
  ['Verified people', 'Every host proves who they are before they can list a space, an event or a service.'],
  ['The whole price first', 'Fees and deposits are shown before you pay, by mobile money or card.'],
  ['Clear ways out', 'Refund rules are written in plain words, and shown before you book.'],
];

/** Search, then every line in turn: spaces, what's on, experiences, services, places, food. Each appears once. */
export function HomePage() {
  const { stays, source, loading } = useHomeStays();
  const { events, loading: eventsLoading } = useHomeEvents();
  const experiences = useHomeExperiences(events, !eventsLoading);
  useReveal(loading || eventsLoading);
  return (
    <div className="home">
      <Seo
        title="Spaces, events, experiences and services in Ghana"
        description={DEFAULT_DESCRIPTION}
        path="/"
        jsonLd={[organizationLd(), websiteLd()]}
      />
      <Hero />
      <Lines />
      {(loading || stays.length > 0) && (
        <div className="home-wrap">
          <StayRail
            stays={stays.slice(0, 12)}
            title={source === 'featured' ? 'Places we love' : 'New on Lotnis'}
            to="/explore"
            loading={loading}
          />
        </div>
      )}
      <EventsFeature events={events} loading={eventsLoading} />
      <div className="home-wrap home-rails">
        <ExperienceRail {...experiences} />
        <ServiceRail />
      </div>
      <Places />
      <FoodSoon />
      <section className="home-wrap promises reveal" aria-label="Why book on Lotnis">
        {PROMISES.map(([title, text]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </section>
      <HostInvite />
    </div>
  );
}

export default HomePage;
