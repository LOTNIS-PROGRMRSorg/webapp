import { createContext, ReactNode, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, useDragControls } from 'motion/react';
import * as m from 'motion/react-m';
import { T } from '@/components/motion';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const CloseContext = createContext<(() => void) | null>(null);
/** Closes the surrounding dialog with its exit animation. Outside a dialog it just calls `fallback`. */
export function useModalClose(fallback: () => void) {
  return useContext(CloseContext) ?? fallback;
}
/** "Cancel" / "Done" inside a dialog: closes it the same graceful way the × does. */
export function ModalCloseButton({
  onClose,
  className = 'button button-quiet',
  children = 'Cancel',
}: {
  onClose: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const close = useModalClose(onClose);
  return (
    <button type="button" className={className} onClick={close}>
      {children}
    </button>
  );
}

const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches;

/**
 * The one dialog frame in the app: dimmed backdrop, title, optional description, close button, Esc / click-outside
 * to close. Keeps keyboard focus inside while open, returns it to whatever opened the dialog on close, and stops
 * the page behind from scrolling.
 *   variant="dialog"  centred card (default)
 *   variant="drawer"  slides in from the right, for filters and other secondary tasks
 * On phones both become a bottom sheet that can be dragged down to dismiss.
 */
export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  wide,
  variant = 'dialog',
  className = '',
  as = 'div',
  onSubmit,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Actions pinned to the bottom while the content scrolls. */
  footer?: ReactNode;
  wide?: boolean;
  variant?: 'dialog' | 'drawer';
  className?: string;
  /** Render the card as a <form> so Enter submits and the submit button can be type="submit". */
  as?: 'div' | 'form';
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const descId = useId();
  const [open, setOpen] = useState(true);
  const [phone] = useState(isPhone);
  const drag = useDragControls();
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const card = ref.current;
    const firstField = card?.querySelector<HTMLElement>(
      'input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea,select',
    );
    // On a phone, focusing a field would throw the keyboard over the sheet before it can be read.
    ((!isPhone() && firstField) || card)?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
        return;
      }
      if (e.key !== 'Tab' || !card) return;
      const items = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);

    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [close]);

  const hidden = phone ? { y: '100%' } : variant === 'drawer' ? { x: '100%' } : { opacity: 0, y: 16, scale: 0.985 };
  const shown = phone ? { y: 0 } : variant === 'drawer' ? { x: 0 } : { opacity: 1, y: 0, scale: 1 };
  const card = {
    className: [
      'modal-card',
      variant === 'drawer' && 'modal-drawer',
      wide && 'modal-wide',
      footer && 'has-foot',
      className,
    ]
      .filter(Boolean)
      .join(' '),
    tabIndex: -1,
    initial: hidden,
    animate: shown,
    exit: hidden,
    transition: phone || variant === 'drawer' ? T.sheet : T.base,
    drag: phone ? ('y' as const) : false,
    dragControls: drag,
    dragListener: false,
    dragConstraints: { top: 0, bottom: 0 },
    dragElastic: { top: 0, bottom: 0.8 },
    onDragEnd: (_: unknown, info: { offset: { y: number }; velocity: { y: number } }) => {
      if (info.offset.y > 120 || info.velocity.y > 600) close();
    },
  } as const;
  const inside = (
    <CloseContext.Provider value={close}>
      {phone && <span className="modal-grip" aria-hidden="true" onPointerDown={(e) => drag.start(e)} />}
      <div className="modal-head">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p id={descId}>{description}</p>}
        </div>
        <button type="button" className="icon-btn" onClick={close} aria-label="Close">
          <X size={20} />
        </button>
      </div>
      {footer ? <div className="modal-body">{children}</div> : children}
      {footer && <div className="modal-foot">{footer}</div>}
    </CloseContext.Provider>
  );

  return (
    <AnimatePresence onExitComplete={onClose}>
      {open && (
        <m.div
          className={`modal${variant === 'drawer' ? ' modal-side' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={T.base}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          {as === 'form' ? (
            <m.form {...card} ref={ref as React.RefObject<HTMLFormElement>} onSubmit={onSubmit}>
              {inside}
            </m.form>
          ) : (
            <m.div {...card} ref={ref as React.RefObject<HTMLDivElement>}>
              {inside}
            </m.div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
}
