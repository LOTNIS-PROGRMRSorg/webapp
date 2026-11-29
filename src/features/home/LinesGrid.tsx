import { ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AuthLink } from '@/features/auth/AuthModal';
import { LINES, partnerMailto } from '@/lib/lines';
import { LINE_ICON } from './homeShared';

/** Phones only: while the section is pinned, vertical scrolling slides the cards sideways until the last one. */
function useScrollSideways() {
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px) and (prefers-reduced-motion: no-preference)');
    const el = pin.current;
    const row = track.current;
    if (!el || !row) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!mq.matches) {
        row.style.transform = '';
        return;
      }
      const room = el.offsetHeight - window.innerHeight;
      const p = room > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / room)) : 0;
      const gutter = 12;
      row.style.transform = `translate3d(${-p * Math.max(0, row.scrollWidth - window.innerWidth + gutter * 2)}px,0,0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return { pin, track };
}

// ── Four equal doors ────────────────────────────────────────────────────────
export function LinesGrid() {
  const { pin, track } = useScrollSideways();
  return (
    <section className="lp-section lp-container lp-lines-sec max-[700px]:pt-10" aria-labelledby="lp-lines-title">
      <div className="lp-lines-pin" ref={pin}>
        <div className="lp-lines-stick">
          <div className="lp-section-head reveal">
            <div>
              <span className="lp-eyebrow">One account · four ways</span>
              <h2 id="lp-lines-title">What we offer</h2>
            </div>
          </div>
          <div className="lp-lines" ref={track}>
            {LINES.map((l, i) => {
              const Icon = LINE_ICON[l.key];
              return (
                <Link
                  key={l.key}
                  to={l.path}
                  className={`lp-line lp-line-${l.key} reveal`}
                  style={{ transitionDelay: `${i * 70}ms` }}
                >
                  <span className="lp-line-top">
                    <span className="lp-line-icon">
                      <Icon size={26} strokeWidth={1.6} />
                    </span>
                    {l.status === 'live' ? (
                      <b className="lp-badge-live">Live now</b>
                    ) : (
                      <b className="lp-badge-soon">Launching soon</b>
                    )}
                  </span>
                  <h3>{l.label}</h3>
                  <p>{l.tagline}</p>
                  <ul>
                    {l.examples.slice(0, 3).map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                  <span className="lp-line-go">
                    {l.status === 'live' ? (l.browseCta ?? 'Browse spaces') : "See what's coming"}{' '}
                    <ArrowRight size={15} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Providers() {
  return (
    <section className="lp-section lp-container reveal" aria-labelledby="lp-providers-title">
      <div className="lp-section-head reveal">
        <div>
          <span className="lp-eyebrow">Earn on Lotnis</span>
          <h2 id="lp-providers-title">Got a space or an event? Get paid for it.</h2>
          <p className="lp-intro">
            One verified account and one payout method. <Link to="/how-it-works">See how Lotnis works</Link>.
          </p>
        </div>
      </div>
      <div className="lp-lines lp-providers">
        {LINES.filter((l) => l.status === 'live').map((l, i) => {
          const Icon = LINE_ICON[l.key];
          return (
            <div key={l.key} className={`lp-line lp-line-${l.key} reveal`} style={{ transitionDelay: `${i * 70}ms` }}>
              <span className="lp-line-top">
                <span className="lp-line-icon">
                  <Icon size={26} strokeWidth={1.6} />
                </span>
                {l.status === 'live' ? (
                  <b className="lp-badge-live">Open now</b>
                ) : (
                  <b className="lp-badge-soon">Soon</b>
                )}
              </span>
              <h3>{l.providerTitle}</h3>
              <p>{l.providerText}</p>
              {l.status === 'live' ? (
                <AuthLink className="lp-line-go" to="/host/start">
                  {l.providerCta} <ArrowRight size={15} />
                </AuthLink>
              ) : (
                <a className="lp-line-go" href={partnerMailto(l.providerMail ?? l.providerTitle)}>
                  {l.providerCta} <ArrowRight size={15} />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
