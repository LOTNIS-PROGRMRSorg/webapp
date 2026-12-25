import type { ReactNode } from 'react';
import { Avatar } from './Photo';
import { Stars } from './Stars';

/** One review: who, when, how many stars, what they said, and the reply if there is one. */
export function Review({
  name,
  date,
  rating,
  children,
  reply,
  replyFrom,
}: {
  name: string;
  date: string;
  rating: number;
  children?: ReactNode;
  reply?: string | null;
  replyFrom: string;
}) {
  return (
    <article className="review">
      <header>
        <Avatar name={name} size="md" />
        <div>
          <b>{name}</b>
          <small>{date}</small>
        </div>
        <Stars value={rating} />
      </header>
      {children && <p>{children}</p>}
      {reply && (
        <blockquote>
          <b>{replyFrom}</b>
          {reply}
        </blockquote>
      )}
    </article>
  );
}
