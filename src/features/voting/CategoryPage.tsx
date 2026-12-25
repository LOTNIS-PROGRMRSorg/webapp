import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShareMenu } from '@/components/share/ShareMenu';
import { fmtDate } from '@/features/events/eventUi';
import { Seo } from '@/lib/seo/seo';
import { NomineeCard } from './NomineeCard';
import { VoteCheckout, VoteStepper } from './VoteCheckout';
import { categoryPath, nomineePath, origin } from './votingShared';
import { costLine, PageFrame, statusLine, usePage, VoteSkeleton } from './votePageShared';
import '@/features/events/events.css';

export function CategoryPage() {
  const { slug = '', categoryId = '' } = useParams();
  const { page, error } = usePage(slug, categoryId);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const cart = useRef<HTMLElement>(null);
  const lines = useMemo(
    () =>
      Object.entries(votes)
        .filter(([, n]) => n > 0)
        .map(([nominee_id, n]) => ({ nominee_id, votes: n })),
    [votes],
  );

  if (error || !page)
    return (
      <PageFrame error={error}>
        <VoteSkeleton />
      </PageFrame>
    );
  const { event, category, voting, nominees } = page;
  const url = `${origin()}${categoryPath(event.slug, category.id)}`;
  const canVote = voting.open && event.status === 'published';
  const max = Math.max(1, ...nominees.map((n) => n.votes ?? 0));
  const chosen = lines.reduce((sum, l) => sum + l.votes, 0);

  return (
    <div className="page vt-page">
      <Seo
        title={`Vote for ${category.name} — ${event.title}`}
        description={`Vote for your favourite in ${category.name} at ${event.title}. ${costLine(page)}.`}
        path={categoryPath(event.slug, category.id)}
        image={event.cover_image_url}
        imageAlt={event.title}
      />
      <Link className="back-link" to={`/events/${event.slug}?tab=vote`}>
        {event.title}
      </Link>
      <header className="vt-head">
        <div>
          <h1>{category.name}</h1>
          <p>
            {fmtDate(event.starts_at)}, {event.venue_name}, {event.city}
          </p>
          {category.description && <p>{category.description}</p>}
          <p className="vt-status">
            <b>{costLine(page)}.</b> {statusLine(page)}
            {category.total_votes != null && ` ${category.total_votes.toLocaleString()} votes so far.`}
            {!voting.show_counts && ' Vote counts are hidden until voting closes.'}
          </p>
        </div>
        <ShareMenu
          url={url}
          title={`${category.name} — ${event.title}`}
          text={`Vote in ${category.name} at ${event.title}! ${costLine(page)}.`}
          heading="Share this category"
          label="Share"
        />
      </header>

      <div className={canVote ? 'evd-layout' : undefined}>
        <div className="vt-grid">
          {nominees.map((n) => (
            <NomineeCard
              key={n.id}
              nominee={n}
              to={nomineePath(event.slug, category.id, n.id)}
              share={((n.votes ?? 0) / max) * 100}
              showCounts={n.votes != null}
              picked={(votes[n.id] ?? 0) > 0}
            >
              {canVote && (
                <VoteStepper
                  compact
                  value={votes[n.id] ?? 0}
                  onChange={(v) => setVotes({ ...votes, [n.id]: v })}
                  label={`Votes for ${n.name}`}
                />
              )}
            </NomineeCard>
          ))}
        </div>
        {canVote && (
          <aside className="evd-buy" ref={cart}>
            <h2>Your votes</h2>
            {lines.length ? (
              <VoteCheckout eventId={event.id} lines={lines} onClear={() => setVotes({})} />
            ) : (
              <p className="tk-empty">Add votes to a contestant and the total shows here.</p>
            )}
          </aside>
        )}
      </div>
      {canVote && chosen > 0 && (
        <div className="evd-bar">
          <div>
            <b>
              {chosen.toLocaleString()} vote{chosen === 1 ? '' : 's'}
            </b>
            <small>
              for {lines.length} contestant{lines.length === 1 ? '' : 's'}
            </small>
          </div>
          <button
            type="button"
            className="button button-primary"
            onClick={() => cart.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Review and pay
          </button>
        </div>
      )}
    </div>
  );
}
