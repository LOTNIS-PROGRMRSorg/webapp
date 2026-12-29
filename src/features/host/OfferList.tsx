import { BedDouble, Ticket, Wrench } from 'lucide-react';

const OFFERS = [
  [BedDouble, 'Spaces', 'A room, a home, an office, a shop or a venue.'],
  [Ticket, 'Events', 'Sell tickets, run voting and scan guests in at the gate.'],
  [Wrench, 'Services', 'Photography, repairs, cleaning, tours or any skill you have.'],
] as const;

/** Everything a host account covers, shown to people deciding whether to apply. */
export function OfferList() {
  return (
    <ul className="host-offers" aria-label="What you can offer">
      {OFFERS.map(([Icon, title, text]) => (
        <li key={title}>
          <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
          <div>
            <b>{title}</b>
            <span>{text}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
