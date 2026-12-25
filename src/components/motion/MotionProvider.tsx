import { ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';

/** The app's one motion curve and timings, matching --ease and --dur in the tokens. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const T = {
  fast: { duration: 0.16, ease: EASE },
  base: { duration: 0.28, ease: EASE },
  slow: { duration: 0.56, ease: EASE },
  sheet: { type: 'spring', stiffness: 420, damping: 42, mass: 0.9 },
} as const;

/** The animation engine arrives after the first paint, so it never delays the page itself. */
const features = () => import('./features').then((m) => m.default);

/** Wraps the app once. Anyone who asks their device for less motion gets fades only, never movement. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user" transition={T.base}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
