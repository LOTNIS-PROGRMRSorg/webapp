import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSession, setSession } from '@/lib/api';
import { CheckoutHeader, GuestHeader, hasMobileNav, HostHeader, MobileNav } from '@/components/headers';
import { usePageFade } from '@/components/motion';
import { SiteFooter } from './SiteFooter';

/** Choosing dates, paying and the confirmation: one calm column with no site navigation around it. */
const isCheckout = (path: string) => /^\/(reserve|reservation|pay|booked)\//.test(path);

/** The host workspace, not the public /hosts/:id profile or /host-agreement. */
const inHostArea = (pathname: string) => /^\/host(\/|$)/.test(pathname);

export function AppShell({ children }: { children: React.ReactNode }) {
  const [session, setCurrentSession] = useState(getSession());
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  usePageFade(main, pathname);
  // A new page always starts at the top (links with #anchors scroll to the anchor instead).
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  // On phones the host workspace tabs scroll sideways; bring the current one into view.
  useEffect(() => {
    if (!inHostArea(pathname)) return;
    const id = requestAnimationFrame(() =>
      document
        .querySelector('.host-nav .host-link-active')
        ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' as ScrollBehavior }),
    );
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  // Pick up sign-in/sign-out from other pages.
  useEffect(() => {
    setCurrentSession(getSession());
  }, [pathname]);
  if (pathname.startsWith('/scan/')) return <>{children}</>;
  const signOut = () => {
    setSession(null);
    setCurrentSession(null);
    navigate('/');
  };
  const skip = (
    <a className="skip-link" href="#main">
      Skip to content
    </a>
  );
  // Hosts working in their workspace get their own header and no guest footer —
  // the guest navigation (Stays, Food, trips…) is irrelevant while managing a business.
  const isHostArea = inHostArea(pathname) && !pathname.startsWith('/host/apply') && pathname !== '/host/start';
  if (isHostArea) {
    return (
      <div className="app-shell app-shell-host">
        {skip}
        <HostHeader onSignOut={signOut} />
        <main id="main" tabIndex={-1} ref={main}>
          {children}
        </main>
      </div>
    );
  }
  if (isCheckout(pathname))
    return (
      <div className="app-shell app-shell-checkout">
        {skip}
        <CheckoutHeader />
        <main id="main" tabIndex={-1} ref={main}>
          {children}
        </main>
      </div>
    );
  const quickNav = hasMobileNav(pathname);
  return (
    <div className={`app-shell${quickNav ? ' has-mnav' : ''}`}>
      {skip}
      <GuestHeader session={session} onSignOut={signOut} />
      <main id="main" tabIndex={-1} ref={main}>
        {children}
      </main>
      <SiteFooter session={session} />
      {quickNav && <MobileNav session={session} />}
    </div>
  );
}
