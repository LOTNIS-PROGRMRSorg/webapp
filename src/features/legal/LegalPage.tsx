import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { SECTIONS } from '@/lib/seo/pages.js';
import { breadcrumbLd, faqLd, Seo, webPageLd } from '@/lib/seo/seo';
import { Doc, UPDATED } from './legalShared';
import { TERMS } from './termsDoc';
import { REFUNDS } from './refundsDoc';
import { PRIVACY } from './privacyDoc';
import { HOSTS } from './hostsDoc';
import { TICKETS } from './ticketsDoc';
import { SERVICES } from './servicesDoc';
import './legal.css';

export const LEGAL_DOCS = [TERMS, TICKETS, SERVICES, REFUNDS, PRIVACY, HOSTS];

export function LegalPage({ doc }: { doc: Doc }) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [doc]);
  return (
    <div className="page legal">
      <Seo
        {...SECTIONS[doc.path]}
        path={doc.path}
        jsonLd={[
          webPageLd(doc.title, doc.intro, doc.path),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: doc.title, path: doc.path },
          ]),
          doc.path === '/refund-policy'
            ? faqLd(
                doc.sections.slice(0, 1).map(() => ({
                  question: 'What do I get back if I cancel a Lotnis booking?',
                  answer: doc.keyPoints.join(' '),
                })),
              )
            : null,
        ]}
      />
      <nav className="legal-tabs" aria-label="Legal documents">
        {LEGAL_DOCS.map((d) => (
          <NavLink key={d.path} to={d.path} className={({ isActive }) => `legal-tab${isActive ? ' on' : ''}`}>
            {d.label}
          </NavLink>
        ))}
      </nav>
      <header className="legal-head">
        <h1>{doc.title}</h1>
        <p className="lead">{doc.intro}</p>
        <small>Last updated {UPDATED}</small>
      </header>
      <div className="legal-grid">
        <aside className="legal-toc" aria-label="On this page">
          <b>On this page</b>
          {doc.sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.title}
            </a>
          ))}
        </aside>
        <article className="legal-body">
          <div className="legal-summary">
            <h2>The short version</h2>
            <ul>
              {doc.keyPoints.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
          {doc.sections.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              {s.body}
            </section>
          ))}
          <p className="legal-foot">
            If we change anything on this page later, your existing bookings keep the prices and refund terms you
            agreed. Questions? Email <a href="mailto:support@lotnis.com">support@lotnis.com</a>.
          </p>
        </article>
      </div>
    </div>
  );
}

export const TermsPage = () => <LegalPage doc={TERMS} />;
export const RefundPolicyPage = () => <LegalPage doc={REFUNDS} />;
export const TicketTermsPage = () => <LegalPage doc={TICKETS} />;
export const PrivacyPage = () => <LegalPage doc={PRIVACY} />;
export const HostAgreementPage = () => <LegalPage doc={HOSTS} />;
export const ServiceTermsPage = () => <LegalPage doc={SERVICES} />;
