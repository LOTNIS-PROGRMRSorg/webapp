/** Placeholder cards with the same shape as the real ones, so nothing jumps when they arrive. */
export function CardSkeletons({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card-skel" aria-hidden="true">
          <i />
          <b />
          <b />
        </div>
      ))}
    </>
  );
}
