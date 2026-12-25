import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './rail.css';

/**
 * The one horizontal row of cards on the site: a title that links to the full list, arrows on pointer devices
 * (only when there is somewhere to go), and native swipe on touch.
 */
export function Rail({
  title,
  to,
  linkLabel = 'See all',
  busy,
  children,
  className = '',
}: {
  title: string;
  to?: string;
  linkLabel?: string;
  busy?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);
  useEffect(() => {
    measure();
    const el = track.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, children]);
  const go = (dir: number) =>
    track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: 'smooth' });

  return (
    <section className={`rail ${className}`} aria-label={title}>
      <header className="rail-head">
        <h2>{title}</h2>
        <div className="rail-tools">
          {to && (
            <Link className="rail-all" to={to}>
              {linkLabel} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          {!(edges.start && edges.end) && (
            <span className="rail-arrows">
              <button type="button" aria-label={`Previous: ${title}`} disabled={edges.start} onClick={() => go(-1)}>
                <ChevronLeft size={20} />
              </button>
              <button type="button" aria-label={`Next: ${title}`} disabled={edges.end} onClick={() => go(1)}>
                <ChevronRight size={20} />
              </button>
            </span>
          )}
        </div>
      </header>
      <div className="rail-track" ref={track} onScroll={measure} aria-busy={busy}>
        {children}
      </div>
    </section>
  );
}

/** Placeholder cards with the same shape as the real ones, so nothing jumps when data arrives. */
export const RailSkeleton = ({ count = 6 }: { count?: number }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <div className="card-skel" key={i} aria-hidden="true">
        <i />
        <b />
        <b />
      </div>
    ))}
  </>
);
