import { PropertyCard } from '@/components/cards';
import { Rail, RailSkeleton } from '@/components/rail';
import type { Property } from '@/types';

/** A row of spaces, e.g. "Popular in Accra". */
export function StayRail({
  stays,
  title,
  to,
  loading,
}: {
  stays: Property[];
  title: string;
  to: string;
  loading: boolean;
}) {
  return (
    <Rail title={title} to={to} busy={loading}>
      {loading ? <RailSkeleton /> : stays.map((stay) => <PropertyCard key={stay.id} property={stay} />)}
    </Rail>
  );
}
