import { AuthLink } from '@/features/auth/AuthModal';
import { Link } from 'react-router-dom';
import { IMAGES } from './homeShared';

const WAYS = [
  ['List a space', 'A room, a home, an office or a venue, by the hour, night, month or year.'],
  ['Sell tickets', 'Set up your event, run voting and scan guests in at the gate.'],
  ['Offer a service or an experience', 'Name your rate, agree a time, and be paid once the job is done.'],
];

/** The one place the home page speaks to hosts. */
export function HostInvite() {
  return (
    <section className="home-wrap host-invite reveal" aria-labelledby="host-invite-title">
      <div className="host-invite-photo">
        <img src={`${IMAGES}/host-portrait.webp`} alt="A host at home in Ghana" loading="lazy" decoding="async" />
      </div>
      <div className="host-invite-copy">
        <h2 id="host-invite-title">Your space, your skill, your event.</h2>
        <ul>
          {WAYS.map(([title, text]) => (
            <li key={title}>
              <b>{title}</b>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <div className="host-invite-actions">
          <AuthLink className="button button-primary button-lg" to="/host/start">
            Become a host
          </AuthLink>
          <Link className="button button-quiet button-lg" to="/how-it-works">
            How it works
          </Link>
        </div>
      </div>
    </section>
  );
}
