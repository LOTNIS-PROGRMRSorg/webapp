import { useState } from 'react';

/** Long copy shows its first reasonable stretch, cut at a word, with a link to open the rest. */
export function ReadMore({ text, limit = 420 }: { text: string; limit?: number }) {
  const [open, setOpen] = useState(false);
  const long = text.length > limit + 80;
  const cut = long ? text.slice(0, limit).replace(/\s+\S*$/, '') : text;
  return (
    <>
      <p className="evd-desc">{open || !long ? text : `${cut}…`}</p>
      {long && (
        <button type="button" className="evd-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </>
  );
}
