import { Link } from 'react-router-dom';
import { breadcrumbLd, faqLd, Seo } from '@/lib/seo/seo';
import type { ReactNode } from 'react';
import './how.css';

// Everything that explains how Lotnis works lives here, so the home page can stay short.

type Step = [title: string, text: string];
const STEPS_GUEST: Step[] = [
  ['Find it', 'Search spaces by place and type, or browse events by city and date.'],
  ['Choose', 'Pick your dates for a stay, or your tickets for an event. The full price is shown first.'],
  ['Pay securely', 'Mobile money (MTN, Telecel, AirtelTigo) or card, handled by Paystack.'],
  ["You're set", 'Stays live in My trips. Tickets arrive by email with a QR code for the gate.'],
];
const STEPS_HOST: Step[] = [
  ['Get verified', 'One application with ID, a selfie and payout details. We review each part.'],
  ['List it', 'Add a space with photos and prices, or create an event with tickets, gates and optional voting.'],
  ['Take bookings', 'Guests pay through Lotnis. You see every booking, ticket and scan in one dashboard.'],
  ['Get paid', 'After the stay or event, straight to your MoMo or bank account, whichever you choose.'],
];

const STEPS_SERVICE_GUEST: Step[] = [
  ['Find a pro', 'Browse providers by city or category, with photos, reviews and clear rates.'],
  ['Send a request', 'Choose a day, time and length of job, and say what you need. Some providers accept offers.'],
  ['Pay once accepted', 'You pay only after they accept. Lotnis holds the money safely.'],
  ['Confirm the job', 'Happy? Confirm and the provider is paid. Something wrong? Tell us and we step in.'],
];
const STEPS_SERVICE_PRO: Step[] = [
  ['Get verified', 'Apply with your ID and payout details so customers can trust you.'],
  ['List your service', 'Add photos, your rate, your area and when you are free.'],
  ['Answer requests', 'Accept, counter with another price, or decline. Pause any time.'],
  ['Get paid', 'After the job is confirmed, straight to your MoMo or bank account.'],
];

export const FAQS = [
  {
    id: 'services',
    question: 'How do I hire a service provider?',
    answer:
      'Open a provider, pick a day and time they are free, say what you need and send the request. You pay only after they accept. Lotnis holds the money and pays the provider once you confirm the job went well.',
  },
  {
    id: 'services-cancel',
    question: 'What if a provider cancels or does not turn up?',
    answer:
      'You are refunded in full. If you cancel after paying, the refund depends on how early you cancel, and the rules are shown on your request. The payment-processing fee is not refundable.',
  },
  {
    id: 'what',
    question: 'What is Lotnis?',
    answer:
      'Lotnis is one place to rent a space (rooms, homes, offices, garages, warehouses and venues), buy tickets for events and hire local service providers across Ghana. Food ordering is coming next, all on the same account.',
  },
  {
    id: 'account',
    question: 'Do I need an account?',
    answer:
      'To rent a space, yes — sign in with Google. To buy event tickets or vote, no: an email address is enough. Signing in just keeps your tickets and receipts together.',
  },
  {
    id: 'pay',
    question: 'Can I pay with mobile money?',
    answer:
      'Yes. Checkout runs through Paystack, which accepts MTN, Telecel and AirtelTigo mobile money as well as Visa and Mastercard. A small payment-processing fee is added at checkout.',
  },
  {
    id: 'when-pay',
    question: 'When do I pay for a stay?',
    answer:
      'If a space confirms instantly, you pay right after you reserve and your dates are held for a short window. If the host reviews requests first, they have 48 hours to reply and you pay only after they accept.',
  },
  {
    id: 'cancel',
    question: 'What if I need to cancel a stay?',
    answer:
      'Every listing shows its refund policy before you book. For example, under a Standard policy you get 100% of the stay price back with 14 or more days to go. If the host cancels, you get everything back.',
  },
  {
    id: 'leave-early',
    question: 'What if I need to leave a stay early?',
    answer:
      "Once you have moved in, give notice from My trips. We ask for 7 nights' notice: give it and there is no extra charge, give less and the missing nights are charged. Your deposit is returned less any evidence-backed deductions you can dispute.",
  },
  {
    id: 'problem',
    question: 'What if something is wrong when I arrive?',
    answer:
      "Report it from My trips within 24–48 hours of checking in. Your host's payout is paused while we look into it. After that window the host is paid and any issue is between you and your host — our support team will still help.",
  },
  {
    id: 'tickets',
    question: 'How do event tickets work?',
    answer:
      'Buy one or several, and send each to a different email if you like. Every ticket has its own QR code and works once. The organiser sets the refund policy, shown before you pay; cancelled events are always refunded in full.',
  },
  {
    id: 'voting',
    question: 'How does paid voting work?',
    answer:
      'Some events run awards or pageants. Each category has a price per vote and its own page, and every contestant has a link to share. Votes are final once paid, and refunded only if voting is cancelled.',
  },
  {
    id: 'verify',
    question: 'How are hosts verified?',
    answer:
      'Hosts submit a government ID, a selfie, proof of address and payout details, and the Lotnis team reviews each requirement separately before the host can take bookings.',
  },
  {
    id: 'host-pay',
    question: 'When do hosts get paid?',
    answer:
      'After delivery: stays 24–48 hours after check-in, event tickets 48 hours after the event ends, and votes 48 hours after voting closes. That is how cancelled events can always be refunded.',
  },
];

function Steps({ title, steps, children }: { title: string; steps: Step[]; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      <ol className="how-steps">
        {steps.map(([t, d]) => (
          <li key={t}>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
      <div className="how-actions">{children}</div>
    </section>
  );
}

export function HowItWorksPage() {
  return (
    <div className="page how">
      <Seo
        title="How Lotnis works"
        description="How to rent a space, buy event tickets or hire a local service provider on Lotnis, how payments and refunds work, and how hosts, organisers and providers get paid."
        path="/how-it-works"
        jsonLd={[
          faqLd(FAQS),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'How it works', path: '/how-it-works' },
          ]),
        ]}
      />
      <header className="how-head">
        <h1>How Lotnis works</h1>
        <p className="lead">
          Rent a space, go to an event, hire a local professional, and earn from what you offer. One account, with clear
          prices and fair rules everywhere.
        </p>
      </header>

      <Steps title="Booking a stay or an event" steps={STEPS_GUEST}>
        <Link className="button button-primary" to="/explore">
          Find a space
        </Link>
        <Link className="button button-secondary" to="/events">
          Find an event
        </Link>
      </Steps>

      <Steps title="Hiring someone" steps={STEPS_SERVICE_GUEST}>
        <Link className="button button-primary" to="/services">
          Find a service
        </Link>
        <Link className="text-link" to="/service-terms">
          Read the service agreement
        </Link>
      </Steps>

      <section className="how-trust">
        <div>
          <h2>Verified people, clear prices, fair rules</h2>
          <dl>
            <dt>Verified hosts</dt>
            <dd>ID, selfie and contact checks before anyone can take a booking.</dd>
            <dt>The full price first</dt>
            <dd>Stay, service fee and deposit, or ticket and processing fee, all shown before you pay.</dd>
            <dt>Refunds worked out for you</dt>
            <dd>Each listing and event shows its refund rules up front.</dd>
            <dt>Fair move-outs</dt>
            <dd>7 nights' notice, honest deposits, and evidence for any deduction.</dd>
          </dl>
        </div>
        <figure className="how-policy">
          <figcaption>Cancelling a stay with a Standard policy</figcaption>
          {(
            [
              ['14 or more days before check-in', 100],
              ['7 to 13 days before', 50],
              ['Under 7 days', 0],
            ] as Array<[string, number]>
          ).map(([l, p]) => (
            <div key={l}>
              <span>{l}</span>
              <b>{p}%</b>
              <i style={{ width: `${p}%` }} />
            </div>
          ))}
          <p>
            of the stay price refunded. Your deposit is returned in full; the Lotnis service fee is not.{' '}
            <Link to="/refund-policy">Read the refund policy</Link>
          </p>
        </figure>
      </section>

      <Steps title="Hosting" steps={STEPS_HOST}>
        <Link className="button button-primary" to="/host">
          Start hosting
        </Link>
        <Link className="text-link" to="/host-agreement">
          Read the host agreement
        </Link>
      </Steps>

      <Steps title="Offering a service" steps={STEPS_SERVICE_PRO}>
        <Link className="button button-primary" to="/host/services/new">
          Offer your service
        </Link>
      </Steps>

      <section className="how-block">
        <h2>Questions</h2>
        <div className="how-faq">
          {FAQS.map((f, i) => (
            <details key={f.id} id={f.id} open={i === 0}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <p className="how-help">
        Still stuck? Email <a href="mailto:support@lotnis.com">support@lotnis.com</a>.
      </p>
    </div>
  );
}
