import type { Experience } from '@/lib/experiences';
import { EventCard } from './EventCard';
import { ServiceCard } from './ServiceCard';

/** An experience is an event or a service underneath, and opens as whichever it is. */
export const ExperienceCard = ({ item }: { item: Experience }) =>
  item.kind === 'event' ? <EventCard ev={item.ev} /> : <ServiceCard s={item.s} />;
