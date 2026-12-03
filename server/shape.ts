import type { DB } from './db';
import { parseJson } from './http';
import { notSuspended } from './accounts';

// Database rows -> the JSON the browser receives. Field names match what the pages already use,
// so the UI changes little when the data source changes.

type Row = Record<string, any>;

// A job lapses 60 days after it is posted or last renewed. Lapsed jobs drop out of the public list but stay with their captain.
export const JOB_LIFETIME_DAYS = 60;
const effectiveJobStatus = (r: Row): 'open' | 'filled' | 'closed' | 'expired' =>
  r.status === 'open' && r.expires_at && r.expires_at <= new Date().toISOString() ? 'expired' : r.status;

export const toJob = (r: Row) => ({
  id: r.id,
  title: r.title,
  boatName: r.boat_name,
  harborId: r.harbor_id,
  pay: r.pay,
  description: r.description,
  authorId: r.author_id,
  captainName: r.captain_name,
  captainRating: r.rating_avg ?? 0,
  captainReviews: r.review_count ?? 0,
  hideCaptainPhone: !!r.hide_captain_phone,
  imageUrl: r.image_url ?? null,
  postedAt: r.posted_at,
  position: r.position ?? '',
  fishery: r.fishery ?? '',
  gear: r.gear ?? '',
  seasonStart: r.season_start ?? '',
  tripLength: r.trip_length ?? '',
  openings: r.openings ?? 1,
  status: effectiveJobStatus(r),
  expiresAt: r.expires_at ?? null,
  updatedAt: r.updated_at ?? r.posted_at,
  ...(r.applicant_count !== undefined ? { applicants: r.applicant_count } : {}),
});

export const toCrew = (r: Row) => ({
  id: r.id,
  authorId: r.author_id,
  name: r.name,
  experience: r.experience,
  location: r.location,
  skills: parseJson<string[]>(r.skills, []),
  certifications: parseJson<string[]>(r.certifications, []),
  roles: parseJson<string[]>(r.roles, []),
  personalGear: r.personal_gear,
  availableDate: r.available_date,
  references: r.references_text,
  preferredFishingMethods: parseJson<string[]>(r.preferred_methods, []),
  bio: r.bio,
  avatar: r.avatar_url ?? '',
  hasResume: !!r.has_resume,
  willingToTravel: !!r.willing_to_travel,
  isActive: r.is_active !== 0,
  rating: r.rating_avg ?? 0,
  reviews: r.review_count ?? 0,
  postedAt: r.posted_at,
  updatedAt: r.updated_at ?? r.posted_at,
});

export const toMessage = (r: Row) => ({
  id: r.id,
  fromId: r.from_id,
  toId: r.to_id,
  type: r.type,
  fromName: r.from_name,
  fromEmail: r.from_email,
  toName: r.to_name,
  jobId: r.job_id,
  jobTitle: r.job_title,
  boatName: r.boat_name,
  position: r.position,
  experience: r.experience,
  message: r.message,
  timestamp: r.created_at,
  read: !!r.is_read,
  status: r.status,
  statusAt: r.status_at ?? null,
  replyCount: r.reply_count ?? 0,
  unreadReplies: r.unread_replies ?? 0,
});

const byPlaceholders = (n: number) => Array(n).fill('?').join(',');

// Attaches like counts, "did I like it" and replies to a page of posts in three queries, not 3N.
export function toPosts(db: DB, rows: Row[], viewerId: string | null) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const marks = byPlaceholders(ids.length);

  const likeCounts = new Map<string, number>(
    (db.prepare(`SELECT post_id, COUNT(*) c FROM post_likes WHERE post_id IN (${marks}) GROUP BY post_id`).all(...ids) as Row[])
      .map((r) => [r.post_id, r.c])
  );
  const mine = new Set<string>(
    viewerId
      ? (db.prepare(`SELECT post_id FROM post_likes WHERE user_id = ? AND post_id IN (${marks})`).all(viewerId, ...ids) as Row[]).map((r) => r.post_id)
      : []
  );
  const repliesByPost = new Map<string, Row[]>();
  for (const rep of db.prepare(`SELECT * FROM post_replies WHERE post_id IN (${marks}) AND ${notSuspended('post_replies.author_id')} ORDER BY created_at`).all(...ids) as Row[]) {
    const list = repliesByPost.get(rep.post_id) ?? [];
    list.push(rep);
    repliesByPost.set(rep.post_id, list);
  }

  return rows.map((r) => {
    const replies = (repliesByPost.get(r.id) ?? []).map((p) => ({
      id: p.id,
      authorId: p.author_id,
      authorName: p.author_name,
      authorRole: p.author_role,
      authorAvatar: p.author_avatar ?? null,
      content: p.content,
      timestamp: p.created_at,
    }));
    return {
      id: r.id,
      authorId: r.author_id,
      authorName: r.author_name,
      authorRole: r.author_role,
      authorAvatar: r.author_avatar ?? null,
      content: r.content,
      tags: parseJson<string[]>(r.tags, []),
      vhfChannel: r.vhf_channel ?? null,
      imageUrl: r.image_url ?? null,
      linkUrl: r.link_url ?? null,
      isPriceReport: !!r.is_price_report,
      priceData: parseJson(r.price_data, null),
      quotePost: parseJson(r.quote_post, null),
      timestamp: r.created_at,
      postedAt: r.created_at,
      likes: likeCounts.get(r.id) ?? 0,
      likedByMe: mine.has(r.id),
      comments: replies.length,
      replies,
      status: r.status,
      isRepost: !!r.is_repost,
      repostOf: r.repost_of ?? null,
      repostedFrom: r.reposted_from ?? null,
      repostedBy: r.reposted_by ?? null,
    };
  });
}
