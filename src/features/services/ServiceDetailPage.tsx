import { BadgeCheck, BriefcaseBusiness, Languages, type LucideIcon, MapPin, Star, Tag, Truck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HostCard } from '@/components/cards';
import { Lightbox } from '@/components/gallery/Lightbox';
import { CategoryIcon } from '@/components/maps/CategoryIcon';
import { LazyMount } from '@/components/maps/LazyMount';
import { MarkerMap } from '@/components/maps/MarkerMap';
import { ErrorState, Review } from '@/components/ui';
import { ReportSection } from '@/features/reports/ReportSection';
import { marketApi, UNIT_NOUN, type ServiceDetail } from '@/lib/api/market';
import { money } from '@/lib/format';
import { isSample } from '@/lib/seo/pages.js';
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
  const [photo, setPhoto] = useState<number | null>(null);
  const request = useRef<HTMLElement>(null);
  const [formInView, setFormInView] = useState(false);
  // Phones: the price bar steps aside while the request form is on screen.
  useEffect(() => {
    const el = request.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [s]);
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
    setPhoto(null);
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
          All services
        </Link>
        <ErrorState>{error}</ErrorState>
      </div>
    );
  if (!s)
    return (
      <div className="page">
        <div className="skeleton-hero" aria-busy="true" />
      </div>
    );

  const hours = DAY.map((d, i) => ({ d, w: s.availability.filter((a) => a.weekday === i) }));
  const goToRequest = () => request.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const canRequest = !s.is_owner && !s.is_paused;
  const facts: Array<{ icon: LucideIcon; title: string; text?: string }> = [
    ...(s.provider?.verified ? [{ icon: BadgeCheck, title: 'Verified provider' }] : []),
    ...(s.travels_to_customer
      ? [{ icon: Truck, title: 'Comes to you', text: `Up to ${s.service_radius_km} km from ${s.city || 'their base'}` }]
      : []),
    ...(s.works_at_own_place
      ? [{ icon: MapPin, title: s.travels_to_customer ? 'Or go to them' : 'You go to them', text: s.city ?? undefined }]
      : []),
    ...(s.languages.length ? [{ icon: Languages, title: 'Speaks', text: s.languages.join(', ') }] : []),
    ...(s.allow_negotiation
      ? [{ icon: Tag, title: 'Open to offers', text: `Up to ${100 - s.min_offer_percent}% less` }]
      : []),
    ...(s.jobs_completed > 0
      ? [
          {
            icon: BriefcaseBusiness,
            title: `${s.jobs_completed} job${s.jobs_completed === 1 ? '' : 's'} done`,
            text: 'Through Lotnis',
          },
        ]
      : []),
  ];

  return (
    <div className="page svc-detail">
      <Seo
        title={`${s.title} in ${s.city ?? 'Ghana'}`}
        description={s.summary || s.description.slice(0, 150)}
        path={`/services/${s.id}`}
        noindex={isSample(s.id)}
        follow
        image={s.photos[0]}
      />
      <Link className="back-link" to={s.category ? `/hire/${s.category.slug}` : '/services'}>
        {s.category ? `All ${s.category.name.toLowerCase()}` : 'All services'}
      </Link>
      {s.is_paused && (
        <div className="callout callout-warn">
          <div>
            <b>Not taking requests right now</b>
            <p>{s.pause_reason || 'The provider has paused this service for the moment.'}</p>
          </div>
        </div>
      )}
      <header className="svc-head">
        <div>
          <h1>{s.title}</h1>
          <p className="svc-meta">
            <span>{s.category?.name ?? 'Service'}</span>
            <span>{s.city || 'Ghana'}</span>
            {s.rating != null && (
              <span className="svc-rate">
                <Star size={14} fill="currentColor" aria-hidden="true" /> {s.rating.toFixed(1)}
                <small>
                  ({s.review_count} {s.review_count === 1 ? 'review' : 'reviews'})
                </small>
              </span>
            )}
          </p>
        </div>
        <ShareMenu
          url={`${SITE_URL}/services/${s.id}`}
          title={s.title}
          text={`${s.title}${s.city ? ` in ${s.city}` : ''} on Lotnis`}
          heading="Share this service"
          label="Share"
        />
      </header>

      <div className={`svc-photos svc-photos-${Math.min(s.photos.length, 3)}`}>
        {s.photos.length ? (
          s.photos.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setPhoto(i)}
              aria-label={`Open photo ${i + 1} of ${s.photos.length}`}
            >
              <img src={src} alt={i === 0 ? s.title : ''} loading={i === 0 ? 'eager' : 'lazy'} />
            </button>
          ))
        ) : (
          <div className="svc-nophoto">
            <CategoryIcon icon={s.category?.icon} size={44} />
          </div>
        )}
        {s.photos.length > 3 && (
          <button type="button" className="svc-allphotos" onClick={() => setPhoto(0)}>
            All {s.photos.length} photos
          </button>
        )}
      </div>
      {photo != null && (
        <Lightbox
          images={s.photos.map((url, i) => ({ url, alt: `${s.title}, photo ${i + 1}` }))}
          index={photo}
          onIndex={setPhoto}
          onClose={() => setPhoto(null)}
        />
      )}

      <div className="svc-layout">
        <div>
          {facts.length > 0 && (
            <ul className="svc-facts">
              {facts.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    <b>{title}</b>
                    {text && <small>{text}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <section className="svc-section">
            <h2>About this service</h2>
            <p className="svc-desc">{s.description}</p>
            {s.tags.length > 0 && (
              <ul className="svc-tags">
                {s.tags.map((t) => (
                  <li key={t}>
                    <Link to={`/services?q=${encodeURIComponent(t)}`}>{t}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {s.provider && (
            <section className="svc-section">
              <h2>Who you’ll hire</h2>
              <HostCard
                host={{
                  id: s.provider.id,
                  name: s.provider.name,
                  verified: s.provider.verified,
                  since: s.provider.since,
                }}
                label="Offered by"
              />
            </section>
          )}

          {s.availability.length > 0 && (
            <section className="svc-section">
              <h2>When they work</h2>
              <dl className="svc-hours">
                {hours.map(({ d, w }) => (
                  <div key={d} className={w.length ? undefined : 'is-closed'}>
                    <dt>{d}</dt>
                    <dd>
                      {w.length
                        ? w.map((x) => `${x.start_time.slice(0, 5)} – ${x.end_time.slice(0, 5)}`).join(', ')
                        : 'Closed'}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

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

          {s.reviews.length > 0 && (
            <section className="svc-section">
              <h2>Reviews</h2>
              {s.rating != null && (
                <p className="review-sum">
                  <Star size={18} fill="currentColor" aria-hidden="true" /> <b>{s.rating.toFixed(1)}</b>
                  <span>
                    from {s.review_count} paid job{s.review_count === 1 ? '' : 's'}
                  </span>
                </p>
              )}
              {s.reviews.map((r) => (
                <Review
                  key={r.id}
                  name={r.reviewer}
                  date={new Date(r.created_at).toLocaleDateString('en-GH', { dateStyle: 'medium' })}
                  rating={r.rating}
                  reply={r.host_reply}
                  replyFrom="Reply from the provider"
                >
                  {r.comment}
                </Review>
              ))}
            </section>
          )}
        </div>

        <aside className="svc-side" ref={request}>
          {s.is_owner ? (
            <div className="svc-ask">
              <h2>This is your service</h2>
              <Link className="button button-secondary" to={`/host/services/${s.id}/edit`}>
                Edit it
              </Link>
            </div>
          ) : (
            <RequestForm s={s} />
          )}
        </aside>
      </div>
      <ReportSection kind="service" target={{ service_id: s.id }} subject={s.title} />
      {canRequest && (
        <div className="svc-dock" data-hidden={formInView || undefined}>
          <div>
            <b>{money(s.currency, s.rate)}</b>
            <small>per {UNIT_NOUN[s.pricing_unit]}</small>
          </div>
          <button type="button" className="button button-primary" onClick={goToRequest} tabIndex={formInView ? -1 : 0}>
            Pick a time
          </button>
        </div>
      )}
    </div>
  );
}
