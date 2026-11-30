import { ApiResponse, Page } from '../models/api.models';
import { Comment, Post } from '../models/post.models';
import { User, UserSummary } from '../models/user.models';

/* The API docs publish no example bodies, so these mappers turn raw API
 * objects into our typed models and tolerate small shape differences
 * (e.g. an id instead of a populated object). */

const idOf = (v: unknown): string =>
  typeof v === 'string' ? v : ((v as { _id?: string; id?: string })?._id ?? (v as { id?: string })?.id ?? '');

export function toUserSummary(raw: unknown): UserSummary {
  if (!raw || typeof raw === 'string') {
    return { _id: (raw as string) ?? '', name: 'Unknown user' };
  }
  const u = raw as Record<string, unknown>;
  return {
    _id: idOf(u),
    name: (u['name'] as string) || (u['username'] as string) || 'Unknown user',
    username: u['username'] as string | undefined,
    photo: u['photo'] as string | undefined,
  };
}

export function toUser(raw: unknown): User {
  const u = (raw ?? {}) as Record<string, unknown>;
  return { ...(u as unknown as User), ...toUserSummary(u) };
}

export function toComment(raw: unknown): Comment {
  const c = (raw ?? {}) as Record<string, unknown>;
  return {
    _id: idOf(c),
    content: (c['content'] as string) ?? '',
    image: (c['image'] as string) || undefined,
    commentCreator: toUserSummary(c['commentCreator'] ?? c['user']),
    post: idOf(c['post']),
    likes: Array.isArray(c['likes']) ? (c['likes'] as unknown[]).map(idOf) : [],
    repliesCount: c['repliesCount'] as number | undefined,
    createdAt: (c['createdAt'] as string) ?? new Date().toISOString(),
  };
}

export function toPost(raw: unknown): Post {
  const p = (raw ?? {}) as Record<string, unknown>;
  const likes = Array.isArray(p['likes']) ? (p['likes'] as unknown[]).map(idOf) : [];
  const comments = Array.isArray(p['comments']) ? (p['comments'] as unknown[]) : [];
  const shared = p['sharedPost'];
  return {
    _id: idOf(p),
    body: (p['body'] as string) ?? '',
    image: (p['image'] as string) || undefined,
    privacy: p['privacy'] as string | undefined,
    user: toUserSummary(p['user']),
    sharedPost: shared && typeof shared === 'object' ? toPost(shared) : null,
    isShare: !!p['isShare'],
    likes,
    likesCount: (p['likesCount'] as number) ?? likes.length,
    commentsCount: (p['commentsCount'] as number) ?? comments.length,
    sharesCount: p['sharesCount'] as number | undefined,
    bookmarked: p['bookmarked'] as boolean | undefined,
    topComment: p['topComment'] ? toComment(p['topComment']) : null,
    createdAt: (p['createdAt'] as string) ?? new Date().toISOString(),
  };
}

/** Reads `data[key]`, accepting a bare array as `data` too. */
export function listFrom(data: unknown, key: string): unknown[] {
  if (Array.isArray(data)) return data;
  const v = (data as Record<string, unknown> | null)?.[key];
  return Array.isArray(v) ? v : [];
}

export function toPage<T>(res: ApiResponse<unknown>, items: T[], requestedPage: number): Page<T> {
  const p = res.meta?.pagination;
  const page = p?.currentPage ?? requestedPage;
  const totalPages = p?.numberOfPages ?? page;
  return {
    items,
    page,
    totalPages,
    total: p?.total ?? items.length,
    hasMore: p ? (p.nextPage != null ? true : page < totalPages) : false,
  };
}
