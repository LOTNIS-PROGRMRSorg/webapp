import type { Nominee } from '@/lib/api/events';

const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens > 10 && tens < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
};

/** A contestant's place, once there are votes to place them by. */
export function RankBadge({ nominee }: { nominee: Pick<Nominee, 'rank' | 'votes'> }) {
  if (!nominee.rank || !(nominee.votes ?? 0)) return null;
  return <span className={`card-tag${nominee.rank === 1 ? ' vt-first' : ''}`}>{ordinal(nominee.rank)}</span>;
}

/** A contestant's portrait, or their initial until there is one. */
export function Portrait({ nominee, eager }: { nominee: Pick<Nominee, 'name' | 'photo_url'>; eager?: boolean }) {
  return nominee.photo_url ? (
    <img src={nominee.photo_url} alt={nominee.name} loading={eager ? 'eager' : 'lazy'} decoding="async" />
  ) : (
    <span className="card-ph vt-initial" aria-hidden="true">
      {nominee.name.slice(0, 1)}
    </span>
  );
}
