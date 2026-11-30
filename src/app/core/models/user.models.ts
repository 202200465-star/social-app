export type Gender = 'male' | 'female';

/** Minimal author info embedded in posts and comments. */
export interface UserSummary {
  _id: string;
  name: string;
  username?: string;
  photo?: string;
}

export interface User extends UserSummary {
  email?: string;
  dateOfBirth?: string;
  gender?: Gender | string;
  cover?: string | null;
  followers?: Array<string | UserSummary>;
  following?: Array<string | UserSummary>;
  followersCount?: number;
  followingCount?: number;
  bookmarksCount?: number;
  createdAt?: string;
}

export interface SignupRequest {
  name: string;
  username: string;
  email: string;
  dateOfBirth: string;
  gender: Gender;
  password: string;
  rePassword: string;
}

export interface SigninRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  password: string;
  newPassword: string;
}

/** `data` payload of signup / signin / change-password. */
export interface AuthData {
  token?: string;
  user?: User;
}

/** Profile view model used by the profile page. */
export interface ProfileView {
  user: User;
  isMe: boolean;
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
}
