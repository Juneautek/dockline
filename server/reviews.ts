import type { DB } from './db';
import { nowIso } from './db';

// Reviews are tied to a real match: an application the captain marked "hired", or a crew offer the deckhand accepted.
// That match is recorded as an engagement when the decision is made. The two people can then review each other, once each,
// a week after the match (a trip may not have started yet, and the wait makes reviewing your own throwaway account a slow business).

export const REVIEW_WAIT_DAYS = 7;
export const REVIEW_EDIT_DAYS = 30;
const DAY = 86400_000;

export const eligibleOn = (startedAt: string) => new Date(Date.parse(startedAt) + REVIEW_WAIT_DAYS * DAY).toISOString();

type MessageRow = { id: string; type: string; from_id: string; to_id: string; job_title?: string | null; position?: string | null; boat_name?: string | null };

export function recordEngagement(db: DB, msg: MessageRow) {
  const crewId = msg.type === 'job_application' ? msg.from_id : msg.to_id;
  const captainId = msg.type === 'job_application' ? msg.to_id : msg.from_id;
  const what = (msg.job_title || msg.position || 'Crew position').trim();
  const context = `${what}${msg.boat_name ? ` on F/V ${msg.boat_name}` : ''}`;
  // Marking someone hired twice does not restart the clock.
  db.prepare('INSERT INTO engagements (id, crew_id, captain_id, context, started_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
    .run(msg.id, crewId, captainId, context, nowIso());
}

// Changing a decision before anyone has reviewed takes the match back. Once a review exists, the match stays.
export function retractEngagement(db: DB, engagementId: string) {
  db.prepare('DELETE FROM engagements WHERE id = ? AND NOT EXISTS (SELECT 1 FROM reviews WHERE engagement_id = ?)').run(engagementId, engagementId);
}

export interface ReviewJson {
  id: string;
  rating: number;
  body: string;
  context: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: 'captain' | 'crew';
  revieweeId: string;
  revieweeName: string;
  response: string | null;
  responseAt: string | null;
  createdAt: string;
  updatedAt: string;
  editableUntil: string;
}

export const toReview = (r: Record<string, any>): ReviewJson => ({
  id: r.id,
  rating: r.rating,
  body: r.body,
  context: r.context ?? '',
  reviewerId: r.reviewer_id,
  reviewerName: r.reviewer_name,
  reviewerRole: r.reviewer_role,
  revieweeId: r.reviewee_id,
  revieweeName: r.reviewee_name,
  response: r.response ?? null,
  responseAt: r.response_at ?? null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  editableUntil: new Date(Date.parse(r.created_at) + REVIEW_EDIT_DAYS * DAY).toISOString(),
});
