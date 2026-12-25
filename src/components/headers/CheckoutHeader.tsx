import { LockKeyhole } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Link } from 'react-router-dom';

/** Booking and payment pages: just the brand and a word of reassurance, so nothing pulls people away mid-payment. */
export function CheckoutHeader() {
  return (
    <header className="hdr hdr-checkout">
      <div className="hdr-inner">
        <Link className="brand" to="/" aria-label="Lotnis home">
          <Logo />
        </Link>
        <span className="hdr-secure">
          <LockKeyhole size={15} aria-hidden="true" /> Secure booking
        </span>
      </div>
    </header>
  );
}
