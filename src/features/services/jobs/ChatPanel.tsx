import { Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/modals';
import { marketApi, type ChatMessage } from '@/lib/api/market';

const SAFETY =
  'For your own safety, do not share your personal details with the other person. Lotnis handles everything on your behalf to protect you.';

/** In-app messages for one job. Phone numbers, e-mails and links are hidden so both sides stay protected. */
export function ChatPanel({ jobId, enabled }: { jobId: string; enabled: boolean }) {
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  /** A message held back until the person decides: it had contact details in it, or asked for them. */
  const [held, setHeld] = useState<{ text: string; hides: boolean } | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    const load = () =>
      marketApi
        .messages(jobId)
        .then((m) => live && setItems(m))
        .catch(() => {});
    load();
    const t = window.setInterval(load, 12_000);
    return () => {
      live = false;
      window.clearInterval(t);
    };
  }, [jobId]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [items.length]);

  const deliver = async (body: string, check: boolean) => {
    const m = await marketApi.send(jobId, body, check);
    setItems((x) => [...x, m]);
    setText('');
    setNotice('');
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      await deliver(text.trim(), true);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'CONTACT_DETAILS' || code === 'CONTACT_REQUEST')
        setHeld({ text: text.trim(), hides: code === 'CONTACT_DETAILS' });
      else setNotice(err instanceof Error ? err.message : 'Could not send');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="job-chat" aria-label="Messages">
      <div className="job-chat-head">
        <h2>Messages</h2>
        <p className="job-chat-safety">
          <ShieldCheck size={18} aria-hidden="true" /> {SAFETY}
        </p>
      </div>
      <div className="job-chat-list">
        {items.length === 0 && <p>No messages yet. Ask anything about the job here.</p>}
        {items.map((m) => (
          <div key={m.id} className={`job-msg ${m.mine ? 'mine' : ''}`}>
            <p>{m.body}</p>
            {m.masked && <small className="job-msg-hidden">Lotnis hid contact details to protect you both. </small>}
            <small>{new Date(m.created_at).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' })}</small>
          </div>
        ))}
        <div ref={end} />
      </div>
      {notice && (
        <p className="job-chat-note">
          <ShieldAlert size={14} /> {notice}
        </p>
      )}
      {enabled ? (
        <form onSubmit={send} className="job-chat-form">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message"
            maxLength={2000}
            aria-label="Message"
          />
          <button className="icon-btn" disabled={busy || !text.trim()} aria-label="Send">
            <Send size={20} />
          </button>
        </form>
      ) : (
        <p className="job-chat-closed">This conversation is closed.</p>
      )}
      {held && (
        <ConfirmDialog
          title="Keep your details private"
          body={
            <>
              {SAFETY}
              {held.hides && ' If you send this message, we will hide the contact details in it.'}
            </>
          }
          cancelLabel="Edit message"
          confirmLabel={held.hides ? 'Send without them' : 'Send anyway'}
          onClose={() => setHeld(null)}
          onConfirm={async () => {
            await deliver(held.text, false);
            setHeld(null);
          }}
        />
      )}
    </section>
  );
}
