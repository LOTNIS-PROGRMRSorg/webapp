// Recently viewed events and services, kept on this device. Spaces use features/stays/explore/spaceMemory.
import { useEffect, useState } from 'react';

export interface RecentItem {
  kind: 'event' | 'service';
  id: string;
  title: string;
  image?: string | null;
  meta?: string;
  href: string;
}

const KEY = 'lotnis_recent_items';
const LIMIT = 12;
const CHANGED = 'lotnis-recent-items';

function read(): RecentItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function rememberItem(item: RecentItem) {
  try {
    const next = [item, ...read().filter((i) => !(i.kind === item.kind && i.id === item.id))].slice(0, LIMIT);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: recently viewed is a convenience only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function useRecentItems() {
  const [list, setList] = useState(read);
  useEffect(() => {
    const sync = () => setList(read());
    window.addEventListener(CHANGED, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return list;
}
