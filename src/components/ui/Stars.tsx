import { Star } from 'lucide-react';

/** A rating as five small stars, read out as "4 out of 5". */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? 'on' : undefined} aria-hidden="true" />
      ))}
    </span>
  );
}
