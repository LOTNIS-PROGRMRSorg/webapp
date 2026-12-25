import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PillTabs } from '@/components/tabs';
import { cedis } from '@/features/events/eventUi';
import type { EventDetail } from '@/lib/api/events';
import { NomineeCard } from './NomineeCard';
import { categoryPath, clientVotingState, nomineePath, votingMessage } from './votingShared';
import '@/features/events/events.css';

/** The event page's voting section: pick a category, then browse its contestants. */
export function VoteShowcase({ ev }: { ev: EventDetail }) {
  const v = ev.voting!;
  const [activeId, setActiveId] = useState(v.categories[0]?.id);
  const category = v.categories.find((c) => c.id === activeId) ?? v.categories[0];
  const leader = useMemo(() => Math.max(1, ...(category?.nominees ?? []).map((n) => n.votes ?? 0)), [category]);
  const message = votingMessage(
    v.state ??
      (v.open
        ? 'open'
        : clientVotingState({ status: ev.status, voting_opens_at: v.opens_at, voting_closes_at: v.closes_at })),
    v.opens_at,
    v.closes_at,
    ev.is_owner,
  );
  if (!category) return null;
  const canVote = v.open && category.is_open;
  // Show the leaders first once the numbers are public; otherwise keep the organiser's order.
  const nominees = v.show_counts
    ? [...category.nominees].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || (b.votes ?? 0) - (a.votes ?? 0))
    : category.nominees;

  return (
    <section className="evd-block" id="vote">
      <h2>Vote</h2>
      <p className="vt-status">
        <b>{message.title}.</b> {message.body}
      </p>
      {v.categories.length > 1 && (
        <PillTabs
          label="Voting categories"
          className="vt-tabs"
          value={category.id}
          onChange={setActiveId}
          tabs={v.categories.map((c) => ({ key: c.id, label: c.name }))}
        />
      )}
      <div className="vt-cat">
        <div>
          <h3>{category.name}</h3>
          <p>
            {category.description && <>{category.description} </>}
            {canVote && `${cedis(category.price_per_vote, ev.currency)} a vote.`}
            {!v.show_counts && ' Results stay hidden until voting closes.'}
          </p>
        </div>
        <Link
          className={`button ${canVote ? 'button-primary' : 'button-secondary'}`}
          to={categoryPath(ev.slug, category.id)}
        >
          {canVote ? 'Vote in this category' : v.show_counts ? 'See results' : 'See contestants'}
        </Link>
      </div>
      <div className="vt-grid">
        {nominees.map((n) => (
          <NomineeCard
            key={n.id}
            nominee={n}
            to={nomineePath(ev.slug, category.id, n.id)}
            share={((n.votes ?? 0) / leader) * 100}
            showCounts={v.show_counts}
          />
        ))}
      </div>
    </section>
  );
}
