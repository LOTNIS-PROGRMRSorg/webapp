import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { EASE } from '@/components/motion';
import type { LineKey } from '@/lib/lines';
import { HeroSearch } from './HeroSearch';
import type { HeroScene } from './heroScene';
import { IMAGES } from './homeShared';

type HeroLine = Exclude<LineKey, 'food'>;
const SCENES: Record<HeroLine, { title: string; text: string; wide: string; tall: string }> = {
  spaces: {
    title: 'Find your place in Ghana.',
    text: 'Homes, rooms, offices and venues from verified hosts, by the night or by the year.',
    wide: `${IMAGES}/hero-terracotta-hallway.webp`,
    tall: `${IMAGES}/hero-terracotta-hallway-portrait.webp`,
  },
  events: {
    title: 'Go somewhere worth talking about.',
    text: 'Concerts, parties and awards nights, with your ticket in your inbox.',
    wide: `${IMAGES}/categories/events.webp`,
    tall: `${IMAGES}/categories/events.webp`,
  },
  experiences: {
    title: 'Do something you will remember.',
    text: 'Tours, classes, tastings and shows, led by people who know the place.',
    wide: `${IMAGES}/hero-carousel/hero-market.webp`,
    tall: `${IMAGES}/hero-carousel/hero-market-portrait.webp`,
  },
  services: {
    title: 'Good hands, close to home.',
    text: 'Photographers, plumbers, cleaners and more. Agree the price before anyone starts.',
    wide: `${IMAGES}/hero-carousel/hero-coast.webp`,
    tall: `${IMAGES}/hero-carousel/hero-coast-portrait.webp`,
  },
};

/** What the page says before anyone has chosen: all of it, not just spaces. */
const WELCOME = {
  title: 'All of Ghana, in one place.',
  text: 'Somewhere to stay, something to do, somewhere to be tonight, and someone to help. Book it and pay by mobile money or card.',
};

/** The depth scene is for machines that will enjoy it: a real pointer, a wide screen, no request for less. */
const wantsScene = () => {
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return (
    !saver &&
    window.matchMedia('(min-width: 1000px) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
  );
};

export function Hero() {
  const [line, setLine] = useState<HeroLine>('spaces');
  const [chosen, setChosen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HeroScene | null>(null);
  const lineRef = useRef(line);
  lineRef.current = line;
  const [live, setLive] = useState(false);

  // Loaded after the page has settled, so the photograph itself is always what paints first.
  useEffect(() => {
    if (!wantsScene()) return;
    let gone = false;
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const start = async () => {
      const { createHeroScene } = await import('./heroScene');
      if (gone || !stage.current) return;
      stage.current.append(canvas);
      const made = await createHeroScene(canvas, SCENES.spaces.wide);
      if (gone) return made?.destroy();
      if (!made) return canvas.remove();
      scene.current = made;
      made.show(SCENES[lineRef.current].wide);
      setLive(true);
    };
    const timer = window.setTimeout(() => start().catch(() => canvas.remove()), 700);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      scene.current?.destroy();
      scene.current = null;
      canvas.remove();
    };
  }, []);
  useEffect(() => scene.current?.show(SCENES[line].wide), [line, live]);

  const now = SCENES[line];
  const { title, text } = chosen ? now : WELCOME;
  const choose = (next: HeroLine) => {
    setChosen(true);
    setLine(next);
  };
  return (
    <section className={`hero${live ? ' is-live' : ''}`} aria-label="Search Lotnis">
      <div className="hero-stage" ref={stage}>
        <AnimatePresence initial={false}>
          <m.picture
            key={live ? 'under-scene' : line}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            <source media="(max-width: 760px)" srcSet={now.tall} />
            <img src={live ? SCENES.spaces.wide : now.wide} alt="" fetchPriority="high" />
          </m.picture>
        </AnimatePresence>
      </div>
      <div className="hero-inner">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            className="hero-copy"
            key={chosen ? line : 'welcome'}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.36, ease: EASE }}
          >
            <h1>{title}</h1>
            <p>{text}</p>
          </m.div>
        </AnimatePresence>
        <HeroSearch line={line} onLine={choose} />
      </div>
    </section>
  );
}
