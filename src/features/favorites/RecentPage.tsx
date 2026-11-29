import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PillTabs } from '@/components/tabs';
import { useState } from 'react';
import { Seo } from '@/lib/seo/seo';
import { useRecentSpaces } from '@/features/stays/explore/spaceMemory';
import { priceOf } from '@/features/stays/explore/SpaceCard';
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
  const count = (t: Tab) => all.filter((i) => i.tab === t).length;

  return (
    <div className="page recent-page">
      <Seo title="Recently viewed" description="Spaces, events and services you looked at on Lotnis." noindex />
      <header className="recent-head">
        <h1>Recently viewed</h1>
        <Link to="/favorites">Favourites</Link>
      </header>
      <PillTabs
        label="Recently viewed by service"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'all' as Tab, label: 'All', count: all.length },
          { key: 'spaces' as Tab, label: 'Spaces', count: count('spaces') },
          { key: 'events' as Tab, label: 'Events', count: count('events') },
          { key: 'services' as Tab, label: 'Services', count: count('services') },
        ]}
      />
      {shown.length ? (
        <div className="recent-grid">
          {shown.map((i) => (
            <Link key={i.key} to={i.href} className="recent-card">
              {i.image ? <img src={i.image} alt="" loading="lazy" /> : <span className="recent-noimg" />}
              <small>{i.label}</small>
              <b>{i.title}</b>
              {i.meta && <span>{i.meta}</span>}
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Clock size={28} aria-hidden="true" />
          <h2>Nothing viewed yet</h2>
          <p>Spaces, events and services you open will show up here.</p>
        </div>
      )}
    </div>
  );
}
