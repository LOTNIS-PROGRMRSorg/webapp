import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Mounts its children only once they are near the viewport, so a map far down a page can't pull the page to it. */
export function LazyMount({ children, minHeight = 320 }: { children: ReactNode; minHeight?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (shown || !host.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true);
      },
      { rootMargin: '150px' },
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [shown]);
  return (
    <div ref={host} style={{ height: '100%', minHeight, overflowAnchor: 'none' }}>
      {shown ? children : null}
    </div>
  );
}
