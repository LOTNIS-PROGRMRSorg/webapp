import { ReactNode, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Photo } from '@/components/ui/Photo';
import './checkout.css';

/**
 * What is being bought and what it costs. Beside the form on wide screens; on phones it folds to a single line
 * with the total, so the step itself comes first.
 */
export function OrderSummary({
  title,
  subtitle,
  cover,
  total,
  totalLabel = 'Total',
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  cover?: string | null;
  total?: string | null;
  totalLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const body = useId();
  return (
    <aside className={`osum${open ? ' open' : ''}`} aria-label="Price summary">
      <button
        type="button"
        className="osum-toggle"
        aria-expanded={open}
        aria-controls={body}
        onClick={() => setOpen((o) => !o)}
      >
        <span>
          {open ? 'Hide details' : 'Show details'} <ChevronDown size={16} aria-hidden="true" />
        </span>
        {total ? <b>{total}</b> : <small>No total yet</small>}
      </button>
      <div className="osum-body" id={body}>
        <div className="osum-head">
          {cover !== undefined && (
            <div className="osum-photo">
              <Photo src={cover} alt="" />
            </div>
          )}
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </div>
        {children}
        {total && (
          <div className="osum-total">
            <span>{totalLabel}</span>
            <b>{total}</b>
          </div>
        )}
      </div>
    </aside>
  );
}
