import { BadgeCheck, BriefcaseBusiness, Languages, MapPin, Star, Tag, Truck, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HostCard } from '@/components/cards';
import { emojiFor } from '@/components/maps/categoryIcons';
import { LazyMount } from '@/components/maps/LazyMount';
import { MarkerMap } from '@/components/maps/MarkerMap';
import { ErrorState, LoadingState } from '@/components/ui';
import { ReportSection } from '@/features/reports/ReportSection';
import { marketApi, UNIT_NOUN, type ServiceDetail } from '@/lib/api/market';
import { money } from '@/lib/format';
import { Seo, SITE_URL } from '@/lib/seo/seo';
import { ShareMenu } from '@/components/share/ShareMenu';
import { useTrackView } from '@/lib/track';
import { rememberItem } from '@/features/favorites/recentItems';
import { RequestForm } from './RequestForm';
import './services.css';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** One provider's service: who they are, what it costs, when they are free, and a form to ask for a time. */
export default function ServiceDetailPage() {
  const { id = '' } = useParams();
  const [s, setS] = useState<ServiceDetail | null>(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  useTrackView('service', s?.id);
  useEffect(() => {
    if (s)
      rememberItem({
        kind: 'service',
        id: s.id,
        title: s.title,
        image: s.photos[0],
        meta: s.city ?? undefined,
        href: `/services/${s.id}`,
      });
  }, [s]);
  useEffect(() => {
    let active = true;
    setS(null);
    setError('');
    setPhoto(0);
    marketApi
      .detail(id)
      .then((service) => {
        if (active) {
          setS(service);
          if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
        }
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Could not load this service.');
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (error)
    return (
      <div className="page">
        <Link className="back-link" to="/services">
          ← All services
        </Link>
        <ErrorState>{error}</ErrorState>
      </div>
    );
  if (!s)
    return (
      <div className="page">
        <LoadingState />
      </div>
    );

  const hours = DAY.map((d, i) => ({ d, w: s.availability.filter((a) => a.weekday === i) }));
  return (
    <div className="page svc-detail">
      <Seo
        title={`${s.title} — ${s.category?.name ?? 'Service'} in ${s.city ?? 'Ghana'}`}
        description={s.summary || s.description.slice(0, 150)}
        path={`/services/${s.id}`}
        image={s.photos[0]}
      />
      <Link className="back-link" to="/services">
        ← All services
      </Link>
      {s.is_paused && (
        <div className="callout callout-warn">
          <div>
            <b>Not taking requests right now</b>
            <p>{s.pause_reason || 'The provider has paused this service for the moment.'}</p>
          </div>
        </div>
      )}
      <header className="svc-detail-header">
        <div className="svc-detail-top">
          <span className="eyebrow">
            {emojiFor(s.category?.icon)} {s.category?.name ?? 'Service'}
          </span>
          <ShareMenu
            url={`${SITE_URL}/services/${s.id}`}
            title={s.title}
            text={`${s.title}${s.city ? ` in ${s.city}` : ''} on Lotnis`}
            heading="Share this service"
            label="Share"
          />
        </div>
        <h1>{s.title}</h1>
        <p className="svc-meta">
          <span>
            <MapPin size={15} /> {s.city || 'Ghana'} · covers {s.service_radius_km} km
          </span>
          {s.rating != null && (
            <span>
              <Star size={14} fill="currentColor" /> {s.rating.toFixed(1)} ({s.review_count})
            </span>
          )}
          {s.jobs_completed > 0 && (
            <span>
              {s.jobs_completed} job{s.jobs_completed === 1 ? '' : 's'} done on Lotnis
            </span>
          )}
        </p>
        {!s.is_owner && !s.is_paused && (
          <a className="button button-primary svc-mobile-request" href="#request-service">
            Check availability
          </a>
        )}
      </header>

      <div className="svc-layout">
        <div className="svc-main">
          <div className={`svc-gallery${s.photos.length > 1 ? ' has-thumbs' : ''}`}>
            <div className="svc-hero-wrap">
              {s.photos.length ? (
                <div
                  className="svc-hero-track"
                  ref={track}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    setPhoto(Math.round(el.scrollLeft / el.clientWidth));
                  }}
                >
                  {s.photos.map((src, i) => (
                    <img
                      key={`${src}-${i}`}
                      className="svc-hero"
                      src={src}
                      alt={`${s.title}, photo ${i + 1} of ${s.photos.length}`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                    />
                  ))}
                </div>
              ) : (
                <div className="svc-hero svc-hero-ph">
                  <span>{emojiFor(s.category?.icon)}</span>
                  <small>No photos provided yet</small>
                </div>
              )}
              {s.photos.length > 1 && (
                <span className="svc-photo-count">
                  {photo + 1} / {s.photos.length}
                </span>
              )}
            </div>
            {s.photos.length > 1 && (
              <div className="svc-thumbs" role="group" aria-label="Service photos">
                {s.photos.map((p, i) => (
                  <button
                    key={`${p}-${i}`}
                    type="button"
                    className={i === photo ? 'on' : ''}
                    onClick={() => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })}
                    aria-label={`Show photo ${i + 1} of ${s.photos.length}`}
                    aria-pressed={i === photo}
                  >
                    <img src={p} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="svc-section">
            <h2>About this service</h2>
            <p className="svc-desc">{s.description}</p>
            {s.tags.length > 0 && (
              <ul className="fact-chips">
                {s.tags.map((t) => (
                  <li key={t}>
                    <Link to={`/services?q=${encodeURIComponent(t)}`}>{t}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="svc-section">
            <h2>Service at a glance</h2>
            <ul className="svc-facts">
              <li>
                {s.provider?.verified ? <BadgeCheck size={19} /> : <UserRound size={19} />}
                <span>
                  <b>Provider</b>
                  <small>{s.provider?.verified ? 'Verified provider' : 'Provider on Lotnis'}</small>
                </span>
              </li>
              {(s.travels_to_customer || s.works_at_own_place) && (
                <li>
                  {s.travels_to_customer ? <Truck size={19} /> : <MapPin size={19} />}
                  <span>
                    <b>Service location</b>
                    <small>
                      {s.travels_to_customer ? 'Travels to you' : ''}
                      {s.travels_to_customer && s.works_at_own_place ? ' · ' : ''}
                      {s.works_at_own_place ? 'Works from their own place' : ''}
                    </small>
                  </span>
                </li>
              )}
              {s.languages.length > 0 && (
                <li>
                  <Languages size={19} />
                  <span>
                    <b>Languages</b>
                    <small>{s.languages.join(', ')}</small>
                  </span>
                </li>
              )}
              <li>
                <Tag size={19} />
                <span>
                  <b>Pricing</b>
                  <small>
                    {money(s.currency, s.rate)} per {UNIT_NOUN[s.pricing_unit]}
                    {s.allow_negotiation ? ` — open to offers (up to ${100 - s.min_offer_percent}% less)` : ''}
                  </small>
                </span>
              </li>
              {s.jobs_completed > 0 && (
                <li>
                  <BriefcaseBusiness size={19} />
                  <span>
                    <b>Experience on Lotnis</b>
                    <small>
                      {s.jobs_completed} completed job{s.jobs_completed === 1 ? '' : 's'}
                    </small>
                  </span>
                </li>
              )}
            </ul>
          </section>

          <section className="svc-section">
            <h2>Provider</h2>
            <HostCard
              host={
                s.provider
                  ? { id: s.provider.id, name: s.provider.name, verified: s.provider.verified, since: s.provider.since }
                  : null
              }
              label="Offered by"
            />
          </section>

          <section className="svc-section">
            <h2>When they work</h2>
            {s.availability.length === 0 ? (
              <p className="muted-inline">
                The provider has not listed working hours. Check the request form for available times.
              </p>
            ) : (
              <ul className="svc-hours">
                {hours.map(({ d, w }) => (
                  <li key={d}>
                    <span>{d}</span>
                    <b>
                      {w.length
                        ? w.map((x) => `${x.start_time.slice(0, 5)}–${x.end_time.slice(0, 5)}`).join(', ')
                        : 'Closed'}
                    </b>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted-inline">Times are Ghana time. Pick a free time in the box to ask for it.</p>
          </section>

          {s.latitude != null && s.longitude != null && (
            <section className="svc-section">
              <h2>Where they cover</h2>
              <div className="svc-areamap">
                <LazyMount>
                  <MarkerMap
                    markers={[
                      {
                        kind: 'service',
                        id: s.id,
                        lat: s.latitude,
                        lng: s.longitude,
                        title: s.title,
                        subtitle: s.city ?? '',
                        price: s.rate,
                        currency: s.currency,
                        unit: s.pricing_unit,
                        icon: s.category?.icon,
                        radius_km: s.service_radius_km,
                        href: `/services/${s.id}`,
                      },
                    ]}
                    selectedKey={`service:${s.id}`}
                    initialCentre={{ lat: s.latitude, lng: s.longitude, zoom: s.service_radius_km > 25 ? 8 : 10 }}
                  />
                </LazyMount>
              </div>
            </section>
          )}

          <section className="svc-section">
            <h2>
              Reviews{' '}
              {s.review_count > 0 && (
                <small>
                  {s.rating?.toFixed(1)} · {s.review_count}
                </small>
              )}
            </h2>
            {s.reviews.length === 0 ? (
              <p className="muted-inline">No reviews yet. Reviews come from people who paid for a job here.</p>
            ) : (
              s.reviews.map((r) => (
                <article className="svc-review" key={r.id}>
                  <div>
                    <b>{r.reviewer}</b>{' '}
                    <span className="ev-stars">
                      {'★'.repeat(r.rating)}
                      <i>{'★'.repeat(5 - r.rating)}</i>
                    </span>{' '}
                    <small>{new Date(r.created_at).toLocaleDateString('en-GH', { dateStyle: 'medium' })}</small>
                  </div>
                  {r.comment && <p>{r.comment}</p>}
                  {r.host_reply && (
                    <p className="svc-reply">
                      <b>Reply from the provider:</b> {r.host_reply}
                    </p>
                  )}
                </article>
              ))
            )}
          </section>
          <ReportSection kind="service" target={{ service_id: s.id }} subject={s.title} />
        </div>

        <aside className="svc-side">
          {s.is_owner ? (
            <div className="svc-ask">
              <p>This is your service.</p>
              <Link className="button button-primary" to={`/host/services/${s.id}/edit`}>
                Edit it
              </Link>
            </div>
          ) : (
            <RequestForm s={s} />
          )}
        </aside>
      </div>
    </div>
  );
}
