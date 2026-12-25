import { fmtTime } from '@/features/events/eventUi';
import type { EventDetail } from '@/lib/api/events';

/** The practical details, only the ones the organiser filled in. */
export function GoodToKnow({ ev }: { ev: EventDetail }) {
  const facts: Array<[string, string | null | undefined]> = [
    ['Doors open', ev.doors_open_at && fmtTime(ev.doors_open_at)],
    ['Age', ev.age_limit],
    ['Dress code', ev.dress_code],
    ['Phone', ev.contact_phone],
    ['Email', ev.contact_email],
    ['Entry', ev.entry_rules],
  ];
  const shown = facts.filter(([, value]) => value);
  if (!shown.length) return null;
  return (
    <section className="evd-block" id="good-to-know">
      <h2>Good to know</h2>
      <dl className="evd-know">
        {shown.map(([label, value]) => (
          <div key={label} className={label === 'Entry' || String(value).length > 20 ? 'wide' : undefined}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
