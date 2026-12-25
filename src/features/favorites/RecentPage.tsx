import { Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PillTabs } from '@/components/tabs';
import { useState } from 'react';
import { PageHeader } from '@/components/ui';
import '@/components/cards/cards.css';
import { Seo } from '@/lib/seo/seo';
import { useRecentSpaces } from '@/features/stays/explore/spaceMemory';
import { priceOf } from '@/features/stays/explore/spacePrice';
import { useRecentItems } from './recentItems';
import './recent.css';

type Tab = 'all' | 'spaces' | 'events' | 'services';

/** Everything the person looked at recently, across Lotnis. Kept on this device. */
export function RecentPage() {
  const spaces = useRecentSpaces();
  const items = useRecentItems();
  const [tab, setTab] = useState<Tab>('all');

  const all = [
    ...spaces.map((p) => {
      const price = priceOf(p);
      const img = [...(p.property_images ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]
        ?.public_url;
      return {
        key: `s${p.id}`,
        tab: 'spaces' as const,
        label: 'Space',
        title: p.name,
        image: img,
        meta: price ? `${price.from ? 'From ' : ''}${price.amount} / ${price.per}` : p.city,
        href: `/stays/${p.id}`,
      };
    }),
    ...items.map((i) => ({
      key: `${i.kind}${i.id}`,
      tab: i.kind === 'event' ? ('events' as const) : ('services' as const),
      label: i.kind === 'event' ? 'Event' : 'Service',
      title: i.title,
      image: i.image,
      meta: i.meta,
      href: i.href,
    })),
  ];
  const shown = tab === 'all' ? all : all.filter((i) => i.tab === tab);
  const tabs = (
    [
      ['all', 'All'],
      ['spaces', 'Spaces'],
      ['events', 'Events'],
      ['services', 'Services'],
    ] as Array<[Tab, string]>
  )
    .filter(([key]) => key === 'all' || all.some((i) => i.tab === key))
    .map(([key, label]) => ({ key, label }));

  return (
    <div className="page">
      <Seo title="Recently viewed" description="Spaces, events and services you looked at on Lotnis." noindex />
      <PageHeader title="Recently viewed" />
      {tabs.length > 2 && <PillTabs label="Recently viewed, by kind" value={tab} onChange={setTab} tabs={tabs} />}
      {shown.length ? (
        <div className="recent-grid">
          {shown.map((i) => (
            <article key={i.key} className="card">
              <div className="card-media">
                {i.image ? (
                  <img src={i.image} alt="" loading="lazy" />
                ) : (
                  <span className="card-ph">
                    <ImageIcon size={28} strokeWidth={1.4} aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="card-body">
                <h3>
                  <Link className="card-link" to={i.href}>
                    {i.title}
                  </Link>
                </h3>
                <p>{[i.label, i.meta].filter(Boolean).join(', ')}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="list-empty">
          <h2>Nothing viewed yet</h2>
          <p>Spaces, events and services you open show up here, on this device only.</p>
          <Link className="button button-secondary" to="/explore">
            Start looking
          </Link>
        </div>
      )}
    </div>
  );
}
