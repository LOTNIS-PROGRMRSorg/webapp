import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  Flag,
  Building2,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Receipt,
  Ticket,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '@/lib/api';
import { HostGate } from '@/features/host/HostGate';

// ─────────────────────────────────────────────────────────────────────────────
// Host workspace — what a verified host sees. It has its own navigation, separate
// from the guest site, organised by business line: accommodation today, with
// Events, Food and Services reserved so each can be switched on later without
// reshaping the workspace. Money (bookings, transactions) is shared across lines.
// ─────────────────────────────────────────────────────────────────────────────

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: boolean };
const GROUPS: Array<{ title?: string; items: Item[] }> = [
  {
    items: [
      { to: '/host', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/host/notifications', label: 'Notifications', icon: Bell, badge: true },
    ],
  },
  {
    title: 'What you offer',
    items: [
      { to: '/host/accommodation', label: 'Spaces', icon: Building2 },
      { to: '/host/events', label: 'Events', icon: Ticket },
      { to: '/host/services', label: 'Services', icon: Wrench },
      { to: '/host/listings', label: 'Pause and stats', icon: BarChart3 },
    ],
  },
  {
    title: 'Customers',
    items: [
      { to: '/host/bookings', label: 'Bookings', icon: CalendarCheck },
      { to: '/host/jobs', label: 'Service jobs', icon: Briefcase },
      { to: '/host/move-outs', label: 'Move-outs', icon: LogOut },
      { to: '/host/reports', label: 'Reports', icon: Flag },
    ],
  },
  {
    title: 'Money',
    items: [
      { to: '/host/earnings', label: 'Earnings', icon: Wallet },
      { to: '/host/transactions', label: 'Transactions', icon: Receipt },
    ],
  },
];

export function HostShell() {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    let live = true;
    const refresh = () =>
      api
        .getUnreadCount()
        .then((n) => live && setUnread(n))
        .catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, 45_000);
    window.addEventListener('lotnis-notifications-read', refresh);
    return () => {
      live = false;
      window.clearInterval(timer);
      window.removeEventListener('lotnis-notifications-read', refresh);
    };
  }, []);

  return (
    <div className="host-shell">
      <aside className="host-nav" aria-label="Host workspace">
        {GROUPS.map((group, i) => (
          <nav key={group.title ?? i} aria-label={group.title ?? 'Workspace'}>
            {group.title && <div className="host-nav-title">{group.title}</div>}
            {group.items.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `host-link${isActive ? ' host-link-active' : ''}`}
              >
                <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                <span>{label}</span>
                {badge && unread > 0 && <em className="host-link-badge">{unread > 99 ? '99+' : unread}</em>}
              </NavLink>
            ))}
          </nav>
        ))}
      </aside>
      <div className="host-content">
        <Outlet />
      </div>
    </div>
  );
}

/** Layout route: the sidebar and every page inside it are only reachable once verified. */
export function HostWorkspace() {
  return <HostGate>{() => <HostShell />}</HostGate>;
}
