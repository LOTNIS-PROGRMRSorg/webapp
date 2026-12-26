import { CalendarCheck2, Heart, House, Search, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthModal } from '@/features/auth/AuthModal';
import type { AuthUser } from '@/types';

const ITEMS = [
  { to: '/', label: 'Home', icon: House, match: /^\/$/ },
  {
    to: '/search',
    label: 'Search',
    icon: Search,
    match: /^\/(search|explore|in\/|rent\/|events$|experiences$|services$|map)/,
  },
  { to: '/favorites', label: 'Saved', icon: Heart, match: /^\/(favorites|recent)/, account: true },
  {
    to: '/trips',
    label: 'Trips',
    icon: CalendarCheck2,
    match: /^\/(trips$|my-tickets|jobs$|transactions)/,
    account: true,
  },
];

/** Screens people browse from. Detail and checkout pages have their own bar at the bottom (price + Reserve). */
export const hasMobileNav = (path: string) => /^\/notifications/.test(path) || ITEMS.some((i) => i.match.test(path));

/** Phones: the four places people go most, under the thumb. */
export function MobileNav({ session }: { session: AuthUser | null }) {
  const { pathname } = useLocation();
  const { openSignIn } = useAuthModal();
  return (
    <nav className="mnav" aria-label="Quick navigation">
      {ITEMS.map(({ to, label, icon: Icon, match, account }) => {
        const on = match.test(pathname);
        return (
          <Link
            key={to}
            to={to}
            className={on ? 'on' : undefined}
            aria-current={on ? 'page' : undefined}
            onClick={(e) => {
              if (!account || session) return;
              e.preventDefault();
              openSignIn(to);
            }}
          >
            <Icon size={22} strokeWidth={on ? 2 : 1.6} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      {!session && (
        <button type="button" onClick={() => openSignIn()}>
          <UserRound size={22} strokeWidth={1.6} aria-hidden="true" />
          Sign in
        </button>
      )}
    </nav>
  );
}
