import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Modal, ModalCloseButton } from '@/components/modals';
import './open-in-app.css';

/**
 * Where to get the app. Switch `live` on once the app can be downloaded there: until then nobody would have
 * anything to open. Add ?app=preview to an address to see the sheet before that.
 */
const STORES = {
  ios: { live: false, name: 'the App Store', url: 'https://apps.apple.com/app/id6852410417' },
  android: { live: false, name: 'Google Play', url: 'https://play.google.com/store/apps/details?id=com.lotnis.lotnis' },
};
type Phone = keyof typeof STORES;

/** Pages the app has a screen for. Keep in step with mobileapp/utils/Share/webLinks.ts and public/.well-known. */
const IN_APP = /^\/(explore|map|favorites|experiences|events(\/[^/]+)?|services(\/[^/]+)?|stays\/[^/]+)?$/;
const SEEN = 'lotnis_app_prompt';

function phoneOf(ua: string): Phone | null {
  if (/iPhone|iPod/.test(ua)) return 'ios';
  if (/Android/.test(ua) && /Mobile/.test(ua)) return 'android';
  return null;
}

/** The address that opens this same page in the app. */
function appLink(phone: Phone, path: string) {
  const target = path.replace(/^\//, '');
  if (phone === 'ios') return `lotnis://${target}`;
  // Android goes to Google Play by itself when the app is not there.
  return `intent://${target}#Intent;scheme=lotnis;package=com.lotnis.lotnis;S.browser_fallback_url=${encodeURIComponent(STORES.android.url)};end`;
}

/**
 * Suggests the app to people on a phone, once per visit. Links tapped in other apps skip this: the phone opens
 * them in Lotnis directly when it is installed. A web page cannot tell whether an app is installed, so it asks.
 */
export function OpenInApp() {
  const { pathname, search } = useLocation();
  const [phone] = useState(() => phoneOf(navigator.userAgent));
  const [open, setOpen] = useState(false);
  const preview = new URLSearchParams(search).get('app') === 'preview';
  const wanted = !!phone && (STORES[phone].live || preview) && IN_APP.test(pathname) && !/[?&]signin=/.test(search);

  useEffect(() => {
    if (!wanted) return;
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(SEEN);
    } catch {
      seen = true; // Storage is off, so it could not be shown only once.
    }
    if (seen) return;
    // Let the page be seen first, and never cover another dialog.
    const timer = setInterval(() => {
      if (document.querySelector('[role="dialog"]')) return;
      clearInterval(timer);
      sessionStorage.setItem(SEEN, '1');
      setOpen(true);
    }, 1500);
    return () => clearInterval(timer);
  }, [wanted]);

  if (!open || !phone) return null;
  const store = STORES[phone];
  const close = () => setOpen(false);
  return (
    <Modal title="Lotnis is better in the app" onClose={close} className="app-sheet">
      <div className="app-sheet-top">
        <img src="/apple-touch-icon.png" alt="" width={60} height={60} />
        <p>Carry on from this page, keep your tickets close and hear back from hosts as soon as they reply.</p>
      </div>
      <a className="button button-primary" href={appLink(phone, pathname)} onClick={close}>
        Open the app
      </a>
      {phone === 'ios' && (
        <a className="button button-secondary" href={store.url}>
          Get it from {store.name}
        </a>
      )}
      <ModalCloseButton onClose={close}>Stay on the website</ModalCloseButton>
    </Modal>
  );
}
