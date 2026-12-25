import { Star } from 'lucide-react';
import { Review } from '@/components/ui';
import { fmtDate } from '@/features/events/eventUi';
import type { EventDetail, eventApi } from '@/lib/api/events';

type Reviews = Awaited<ReturnType<typeof eventApi.reviews>>;

/** Only shown once there is something to read: an upcoming event has no reviews, and saying so helps nobody. */
export function ReviewsSection({ ev, reviews }: { ev: EventDetail; reviews: Reviews }) {
  if (!reviews.length) return null;
  return (
    <section className="evd-block" id="reviews">
      <h2>Reviews</h2>
      {ev.rating && (
        <p className="review-sum">
          <Star size={18} fill="currentColor" aria-hidden="true" /> <b>{ev.rating.average}</b>
          <span>
            from {ev.rating.count} {ev.rating.count === 1 ? 'person' : 'people'} who went
          </span>
        </p>
      )}
      {reviews.map((r) => (
        <Review
          key={r.id}
          name={r.reviewer_name || 'Attendee'}
          date={fmtDate(r.created_at)}
          rating={r.rating}
          reply={r.host_reply}
          replyFrom="Reply from the organiser"
        >
          {r.comment}
        </Review>
      ))}
    </section>
  );
}
