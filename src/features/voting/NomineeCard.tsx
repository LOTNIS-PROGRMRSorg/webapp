import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Nominee } from '@/lib/api/events';
import { Portrait, RankBadge } from './RankBadge';

/** A contestant: portrait, name and, when the organiser shows them, votes so far. */
export function NomineeCard({
  nominee,
  to,
  share,
  showCounts,
  picked,
  children,
}: {
  nominee: Nominee;
  to: string;
  /** 0–100, this contestant's votes relative to the leader. */
  share: number;
  showCounts: boolean;
  picked?: boolean;
  /** Controls under the card, such as how many votes to give. */
  children?: ReactNode;
}) {
  const votes = nominee.votes ?? 0;
  return (
    <article className={`vt-card${picked ? ' is-picked' : ''}`}>
      <div className="card">
        <div className="card-media">
          <Portrait nominee={nominee} />
        </div>
        {showCounts && <RankBadge nominee={nominee} />}
        <div className="card-body">
          <h3>
            <Link className="card-link" to={to}>
              {nominee.name}
            </Link>
          </h3>
          {nominee.code && <p>Code {nominee.code}</p>}
          {showCounts && (
            <>
              <p>
                {votes.toLocaleString()} vote{votes === 1 ? '' : 's'}
              </p>
              <div className="vt-share" aria-hidden="true">
                <i style={{ transform: `scaleX(${Math.max(votes ? share : 0, 0) / 100})` }} />
              </div>
            </>
          )}
        </div>
      </div>
      {children}
    </article>
  );
}
