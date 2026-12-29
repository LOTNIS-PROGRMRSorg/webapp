import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { AuthLink } from '@/features/auth/AuthModal';
import type { AuthUser } from '@/types';

type Item = { to: string; label: string; auth?: boolean };

const discover: Item[] = [
  { to: '/explore', label: 'Spaces' },
  { to: '/events', label: 'Events' },
  { to: '/experiences', label: 'Experiences' },
  { to: '/services', label: 'Services' },
  { to: '/food', label: 'Food, coming soon' },
  { to: '/map', label: 'Map' },
];
const places: Item[] = [
  { to: '/in/accra', label: 'Accra' },
  { to: '/in/kumasi', label: 'Kumasi' },
  { to: '/in/cape-coast', label: 'Cape Coast' },
  { to: '/in/takoradi', label: 'Takoradi' },
  { to: '/in/aburi', label: 'Aburi' },
];
const rent: Item[] = [
  { to: '/rent/apartment', label: 'Apartments' },
  { to: '/rent/house', label: 'Houses' },
  { to: '/rent/room', label: 'Rooms' },
  { to: '/rent/office', label: 'Offices' },
  { to: '/rent/venue', label: 'Venues' },
];
const lotnis: Item[] = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/host/start', label: 'Become a host', auth: true },
  { to: '/refund-policy', label: 'Refunds and cancellations' },
];
const legal: Item[] = [
  { to: '/terms', label: 'Terms' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/ticket-terms', label: 'Tickets' },
  { to: '/service-terms', label: 'Service agreement' },
  { to: '/host-agreement', label: 'Host agreement' },
];

const Column = ({ title, items }: { title: string; items: Item[] }) => (
  <div>
    <h2>{title}</h2>
    <ul>
      {items.map((i) => (
        <li key={i.to}>{i.auth ? <AuthLink to={i.to}>{i.label}</AuthLink> : <Link to={i.to}>{i.label}</Link>}</li>
      ))}
    </ul>
  </div>
);

export function SiteFooter({ session }: { session: AuthUser | null }) {
  const account: Item[] = session
    ? [
        { to: '/trips', label: 'My trips' },
        { to: '/my-tickets', label: 'My tickets' },
        { to: '/transactions', label: 'Payments' },
      ]
    : [];
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-grid">
          <div>
            <Link className="footer-logo" to="/" aria-label="Lotnis home">
              <Logo />
            </Link>
            <p className="footer-line">Places, people and moments across Ghana.</p>
          </div>
          <Column title="Discover" items={discover} />
          <Column title="Rent" items={rent} />
          <Column title="Places" items={places} />
          <Column title="Lotnis" items={[...lotnis, ...account]} />
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Lotnis</span>
          <nav aria-label="Legal">
            {legal.map((i) => (
              <Link key={i.to} to={i.to}>
                {i.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
