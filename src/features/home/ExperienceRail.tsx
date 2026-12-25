import { ExperienceCard } from '@/components/cards';
import { Rail, RailSkeleton } from '@/components/rail';
import type { Experience } from '@/lib/experiences';

/** Things to do, dated or arranged with a guide; hidden when there are none. */
export function ExperienceRail({ items, loading }: { items: Experience[]; loading: boolean }) {
  if (!loading && !items.length) return null;
  return (
    <Rail title="Things to do" to="/experiences" linkLabel="All experiences" busy={loading}>
      {loading ? <RailSkeleton /> : items.map((item) => <ExperienceCard key={item.id} item={item} />)}
    </Rail>
  );
}
