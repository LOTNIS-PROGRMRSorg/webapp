import { FormEvent, ReactNode } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import './listing.css';

/** The search row at the top of a listing page: one field, one button, and Filters beside it. */
export function ListSearch({
  value,
  onChange,
  onSubmit,
  placeholder,
  label,
  onFilters,
  filterCount = 0,
  action,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  label: string;
  /** Leave out on pages with nothing to filter. */
  onFilters?: () => void;
  filterCount?: number;
  /** One extra control inside the field, such as "Near me". */
  action?: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(value.trim());
  };
  return (
    <div className="ls">
      <form className="ls-field" role="search" onSubmit={submit}>
        <Search size={20} strokeWidth={1.8} aria-hidden="true" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
          enterKeyHint="search"
        />
        {value && (
          <button
            type="button"
            className="ls-clear"
            aria-label="Clear search"
            onClick={() => {
              onChange('');
              onSubmit('');
            }}
          >
            <X size={14} />
          </button>
        )}
        {action}
        <button type="submit" className="ls-go">
          <Search size={18} aria-hidden="true" /> <span>Search</span>
        </button>
      </form>
      {onFilters && (
        <button type="button" className="ls-filters" onClick={onFilters}>
          <SlidersHorizontal size={18} strokeWidth={1.8} aria-hidden="true" /> <span>Filters</span>
          {filterCount > 0 && <b aria-label={`${filterCount} on`}>{filterCount}</b>}
        </button>
      )}
    </div>
  );
}

/** Filters that are on, each removable by itself. */
export function ActiveFilters({
  items,
  onClear,
}: {
  items: Array<{ label: string; clear: () => void }>;
  onClear: () => void;
}) {
  if (!items.length) return null;
  return (
    <div className="ls-active">
      {items.map((c) => (
        <button key={c.label} type="button" className="ls-chip" onClick={c.clear} aria-label={`Remove ${c.label}`}>
          {c.label} <X size={13} aria-hidden="true" />
        </button>
      ))}
      <button type="button" className="ls-reset" onClick={onClear}>
        Clear all
      </button>
    </div>
  );
}

/** One question in the filter drawer, answered by choosing a single pill. */
export function FilterChoice({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: Array<{ key: string; label: string }>;
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <section className="ls-group">
      <h3>{title}</h3>
      <div role="radiogroup" aria-label={title}>
        {options.map((o) => (
          <button key={o.key} type="button" role="radio" aria-checked={value === o.key} onClick={() => onChange(o.key)}>
            {o.label}
          </button>
        ))}
      </div>
    </section>
  );
}
