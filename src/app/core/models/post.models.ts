import { UserSummary } from './user.models';

export interface Comment {
  _id: string;
  content: string;
  image?: string;
  commentCreator: UserSummary;
  post: string;
  likes: string[];
  repliesCount?: number;
  createdAt: string;
}

export interface Post {
  _id: string;
  body: string;
  image?: string;
  privacy?: string;
  user: UserSummary;
  sharedPost?: Post | null;
  isShare?: boolean;
  likes: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount?: number;
  bookmarked?: boolean;
  topComment?: Comment | null;
  createdAt: string;
}
