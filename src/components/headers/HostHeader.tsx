import { useState } from 'react';
import { Menu, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { NotificationBell } from '@/features/account/notifications';

/** Header for the host workspace — replaces the guest header while managing a business. */
export function HostHeader({ onSignOut }: { onSignOut: () => void }) {
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <header className="host-header">
      <div className="host-header-inner">
        <Link className="brand" to="/host" aria-label="Lotnis for hosts">
          <Logo /> <em className="host-chip">for hosts</em>
        </Link>
        <div className="host-header-actions">
          <Link className="hdr-host" to="/">
            Guest site
          </Link>
          <NotificationBell />
          <button
            type="button"
            className="hdr-account"
            aria-label="Account"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen(!accountOpen)}
          >
            <Menu size={16} aria-hidden="true" /> <UserRound size={18} aria-hidden="true" />
          </button>
          {accountOpen && (
            <div className="hdr-menu" onClick={() => setAccountOpen(false)}>
              <Link to="/">Guest site</Link>
              <Link to="/trips">My trips</Link>
              <Link to="/host/notifications">Notifications</Link>
              <hr />
              <button onClick={onSignOut}>Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
