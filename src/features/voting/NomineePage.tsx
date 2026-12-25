import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShareBar } from '@/components/share/ShareBar';
import { cedis, fmtDate } from '@/features/events/eventUi';
import { Seo } from '@/lib/seo/seo';
import { Portrait, RankBadge } from './RankBadge';
import { VoteCheckout, VoteStepper } from './VoteCheckout';
import { categoryPath, nomineePath, origin, shareText } from './votingShared';
import { PageFrame, statusLine, usePage, VoteSkeleton } from './votePageShared';
import '@/features/events/events.css';

// ── Contestant page — the link a contestant shares ───────────────────────────

export function NomineePage() {
  const { slug = '', categoryId = '', nomineeId = '' } = useParams();
  const { page, error } = usePage(slug, categoryId, nomineeId);
  const [count, setCount] = useState(10);

  if (error || !page || !page.nominee)
    return (
      <PageFrame error={error}>
        <VoteSkeleton />
      </PageFrame>
    );
  const { event, category, voting, nominee } = page;
  const url = `${origin()}${nomineePath(event.slug, category.id, nominee.id)}`;
  const canVote = voting.open && event.status === 'published';
  const price = cedis(category.price_per_vote, event.currency);

  return (
    <div className="page vt-page">
      <Seo
        title={`Vote for ${nominee.name} as ${category.name} — ${event.title}`}
        description={`Vote for ${nominee.name} as ${category.name} at ${event.title}. A vote costs ${price}.`}
        path={nomineePath(event.slug, category.id, nominee.id)}
        image={nominee.photo_url || event.cover_image_url}
        imageAlt={nominee.name}
      />
      <Link className="back-link" to={categoryPath(event.slug, category.id)}>
        Everyone in {category.name}
      </Link>
      <div className="vt-person">
        <div className="vt-photo">
          <Portrait nominee={nominee} eager />
          <RankBadge nominee={nominee} />
        </div>
        <div className="vt-about">
          <p className="evd-kind">{category.name}</p>
          <h1>{nominee.name}</h1>
          <p>
            <Link className="text-link" to={`/events/${event.slug}`}>
              {event.title}
            </Link>
            , {fmtDate(event.starts_at)}, {event.venue_name}, {event.city}
          </p>
          {nominee.bio && <p className="evd-desc">{nominee.bio}</p>}
          <dl className="evd-know">
            {nominee.votes != null && (
              <div>
                <dt>Votes</dt>
                <dd>{nominee.votes.toLocaleString()}</dd>
              </div>
            )}
            <div>
              <dt>Price</dt>
              <dd>{price} a vote</dd>
            </div>
            {nominee.code && (
              <div>
                <dt>Code</dt>
                <dd>{nominee.code}</dd>
              </div>
            )}
          </dl>

          <section className="vt-vote">
            {canVote ? (
              <>
                <h2>How many votes?</h2>
                <VoteStepper value={count} onChange={setCount} label={`Votes for ${nominee.name}`} />
                {count > 0 && <VoteCheckout eventId={event.id} lines={[{ nominee_id: nominee.id, votes: count }]} />}
              </>
            ) : (
              <p className="vt-status">{statusLine(page)}</p>
            )}
          </section>
          <section className="vt-vote">
            <h2>Share {nominee.name}’s page</h2>
            <ShareBar
              url={url}
              title={`Vote for ${nominee.name}`}
              text={shareText(nominee.name, category.name, event.title, price, url)}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
