import { RefObject, useLayoutEffect, useRef } from 'react';

/** `/stays/abc` and `/stays/xyz` are different pages; `/explore` and `/in/accra` are the same one, filtered. */
const screenOf = (path: string) => {
  const [, first = '', second = ''] = path.split('/');
  if (['explore', 'in', 'rent'].includes(first)) return 'explore';
  return `${first}/${second}`;
};

/**
 * A short fade as one screen replaces another. Opacity only, and played on the existing element, so sticky and
 * fixed children keep working and no page state is thrown away.
 */
export function usePageFade(ref: RefObject<HTMLElement | null>, pathname: string) {
  const last = useRef(screenOf(pathname));
  useLayoutEffect(() => {
    const screen = screenOf(pathname);
    if (screen === last.current) return;
    last.current = screen;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, [pathname, ref]);
}
