import { Link, useSearchParams } from 'react-router-dom';
import { lineByKey, partnerMailto, type LineKey } from '@/lib/lines';
import { breadcrumbLd, faqLd, Seo, webPageLd } from '@/lib/seo/seo';
import './how.css';

/** /food, /services and /events: a real page for each line that isn't live yet — what it will be,
 *  who can offer it, how it will work — so the line is findable, honest, and ready to launch. */
export function LineLanding({ lineKey }: { lineKey: Exclude<LineKey, 'spaces'> }) {
  const line = lineByKey(lineKey);
  const [params] = useSearchParams();
  const wanted = params.get('query')?.trim();
  const where = params.get('where')?.trim();
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: line.label, path: line.path },
  ];
  return (
    <div className="page how">
      <Seo
        title={line.seo.title}
        description={line.seo.description}
        path={line.path}
        noindex
        follow
        jsonLd={[
          webPageLd(line.seo.title, line.seo.description, line.path),
          breadcrumbLd(crumbs),
          line.faqs.length ? faqLd(line.faqs) : null,
        ]}
      />
      <header className="how-head">
        <h1>{line.tagline}</h1>
        <p className="lead">{line.summary}</p>
        <p className="how-note">
          {wanted
            ? `${line.label} isn't live yet, so we can't search for “${wanted}”${where ? ` near ${where}` : ''}. Ask us to tell you when it is.`
            : `${line.label} is launching soon.`}
        </p>
        <div className="how-actions">
          <a className="button button-primary" href={partnerMailto(`Notify me when ${line.label} launches`)}>
            Notify me at launch
          </a>
          <Link className="text-link" to="/explore">
            Browse spaces now
          </Link>
        </div>
      </header>

      <section>
        <h2>How it will work</h2>
        <ol className="how-steps">
          {line.steps.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>{line.categoriesTitle}</h2>
        <ul className="how-list">
          {line.categories.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="how-trust">
        <div>
          <h2>{line.providerTitle}</h2>
          <p>
            {line.providerText} One verified Lotnis account covers every line, and payouts go to mobile money or your
            bank.
          </p>
          <div className="how-actions">
            <a className="button button-primary" href={partnerMailto(line.providerMail ?? line.providerTitle)}>
              {line.providerCta}
            </a>
          </div>
        </div>
      </section>

      {line.faqs.length > 0 && (
        <section>
          <h2>Questions</h2>
          <div className="how-faq">
            {line.faqs.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
