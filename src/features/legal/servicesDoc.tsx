import { Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Doc, L, P } from './legalShared';

// ─────────────────────────────────────────────────────────────────────────────
// Service agreement: hiring and providing local services
// ─────────────────────────────────────────────────────────────────────────────
export const SERVICES: Doc = {
  path: '/service-terms',
  label: 'Service agreement',
  title: 'Service Agreement',
  icon: Wrench,
  intro:
    'The rules for hiring a local professional on Lotnis, and for offering your skills: requests, prices, payment, cancellations, completion and disputes.',
  keyPoints: [
    'You send a request first. You pay only after the provider accepts it.',
    'Lotnis holds your payment and releases it to the provider when the job is confirmed.',
    'The total, including the payment-processing fee, is shown before you pay.',
    'Cancelling follows the refund rules shown on the request; the processing fee is not refundable.',
    'Providers are independent professionals, not employees or agents of Lotnis.',
  ],
  sections: [
    {
      id: 'about',
      title: '1. About Lotnis Services',
      body: (
        <>
          <P>
            Lotnis Services is a marketplace that connects customers with independent providers such as cleaners,
            photographers, tour guides, technicians and tutors. Lotnis is not the provider of any service and is not a
            party to the agreement between a customer and a provider. We run the request, payment, refund and dispute
            process described here.
          </P>
          <P>
            These terms apply together with our <Link to="/terms">Terms of Use</Link> and{' '}
            <Link to="/privacy">Privacy Policy</Link>. If they differ for a service booking, this agreement applies.
          </P>
        </>
      ),
    },
    {
      id: 'requests',
      title: '2. Requesting a service',
      body: (
        <L
          items={[
            'Choose a day and time the provider is free, how long you need them, and tell them what you need.',
            'Some providers let you offer a lower price. They can accept, reply with another price, or decline.',
            'A request is not a confirmed booking. The job is agreed only when the provider accepts and you pay.',
            'The exact address is shared with the provider only after you have paid.',
          ]}
        />
      ),
    },
    {
      id: 'price',
      title: '3. Prices and payment',
      body: (
        <>
          <P>
            The agreed price is what the provider asked for or the price you both settled on. A payment-processing fee
            charged by our payment provider is added at checkout and shown before you confirm. You can pay with MTN,
            Telecel or AirtelTigo mobile money, or by card.
          </P>
          <P>
            Lotnis holds your payment. The provider is paid after the job is completed and you confirm it went well, or
            automatically after the confirmation period if you do not respond and have not raised a problem. Lotnis's
            commission is taken from the provider's side, so you pay the agreed price.
          </P>
          <P>
            Do not pay a provider outside Lotnis for a booking made on Lotnis. We cannot protect payments made
            elsewhere.
          </P>
        </>
      ),
    },
    {
      id: 'cancel',
      title: '4. Cancelling and refunds',
      body: (
        <>
          <L
            items={[
              'Before you pay, you can withdraw a request at any time at no cost.',
              'After you pay, cancelling early enough gets the full job price back. Later cancellations get a partial refund. The cut-off times and percentages are shown on your request.',
              'If the provider cancels, declines after accepting, or does not turn up, you are refunded in full.',
              'The payment-processing fee is not refundable.',
            ]}
          />
          <P>Refunds are sent to the method you paid with. See the Refund Policy for timings.</P>
        </>
      ),
    },
    {
      id: 'job',
      title: '5. Doing the job',
      body: (
        <>
          <P>
            <b>Customers</b> should be reachable, give accurate details and access, and treat the provider with respect.
            Providers may leave if they feel unsafe.
          </P>
          <P>
            <b>Providers</b> should arrive on time, do the work as described, keep to the agreed price, and not ask for
            extra payment outside Lotnis. Any extra work must be agreed through Lotnis before it starts.
          </P>
        </>
      ),
    },
    {
      id: 'complete',
      title: '6. Completion, reviews and disputes',
      body: (
        <>
          <L
            items={[
              'When the job is done the provider marks it complete and you are asked to confirm it.',
              'If something went wrong, report it before you confirm. The provider payout is paused while Lotnis looks into it.',
              'Send us any photos, messages or other evidence. We review both sides and decide fairly; the outcome may be a full or partial refund, or payment to the provider.',
              'Reviews must be honest and about your own experience. We may remove reviews that are abusive or fake.',
            ]}
          />
        </>
      ),
    },
    {
      id: 'providers',
      title: '7. For providers',
      body: (
        <L
          items={[
            'You must be 18 or over, be verified by Lotnis, and be legally allowed to do the work you list. Some trades may need licences or certificates.',
            'You are an independent professional: you set your rates, hours and area, and you are responsible for your own tools, insurance, taxes and conduct.',
            'Listings must be truthful. Photos must show your real work, and you must hold the rights to them.',
            'Respond to requests promptly and keep your availability up to date, or pause your service.',
            'Lotnis takes a commission from each completed job and pays you the rest by mobile money or bank transfer.',
          ]}
        />
      ),
    },
    {
      id: 'safety',
      title: '8. Safety and what is not allowed',
      body: (
        <L
          items={[
            'Illegal services, services that put people at risk, and anything adult or exploitative are not allowed.',
            'No harassment, discrimination, threats or violence, by customers or providers.',
            'Do not share anyone’s private details or share contact details to take a booking outside Lotnis.',
            'We may suspend listings or accounts that break these rules, and report serious cases to the authorities.',
          ]}
        />
      ),
    },
    {
      id: 'liability',
      title: '9. Responsibility',
      body: (
        <P>
          Providers are responsible for the quality and safety of their work. Lotnis does not guarantee any provider or
          outcome and is not liable for loss or damage caused by a provider, beyond what the law requires and the amount
          you paid for the booking. Nothing here limits rights you have under Ghanaian consumer law.
        </P>
      ),
    },
    {
      id: 'contact',
      title: '10. Contact',
      body: (
        <P>
          Questions or a problem with a booking? Email <a href="mailto:support@lotnis.com">support@lotnis.com</a>.
        </P>
      ),
    },
  ],
};
