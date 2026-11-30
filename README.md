# Pulse — Angular Social Media App

A social media web app built with **Angular 22** (standalone components, signals, zoneless) on top of the
**Route Posts API** — `https://route-posts.routemisr.com`.

## Run it

Requirements: Node.js 20.19+ (22 LTS recommended) and npm.

```bash
npm install
npm start            # same as: ng serve  →  http://localhost:4200
```

Production build:

```bash
npm run build        # output in dist/social-app/browser
```

## Features

| Requirement | Where | API endpoint |
|---|---|---|
| Sign up (all API fields + validation) | `/register` | `POST /users/signup` |
| Log in | `/login` | `POST /users/signin` |
| Home feed (All / Following, infinite scroll) | `/` | `GET /posts`, `GET /posts/feed?only=following` |
| Post details + all comments | `/posts/:id` | `GET /posts/:id`, `GET /posts/:id/comments` |
| Profile (own + other users, follow, photo upload) | `/profile`, `/profile/:id` | `GET /users/profile-data`, `GET /users/:id/profile`, `GET /users/:id/posts`, `PUT /users/:id/follow`, `PUT /users/upload-photo` |
| Create post (text + image) | `/posts/new` and the composer on Home | `POST /posts` (multipart) |
| Update post (prefilled, replace/remove image) | `/posts/:id/edit` | `PUT /posts/:id` (multipart) |
| Delete post (confirmation dialog) | post ⋯ menu | `DELETE /posts/:id` |
| Like post | post card | `PUT /posts/:id/like` |
| Create / edit / delete comment | post details | `POST`, `PUT`, `DELETE /posts/:id/comments/:commentId` (multipart) |
| Change password (show/hide, confirm, strength rules) | `/change-password` | `PATCH /users/change-password` |

Permissions: edit/delete menus appear only on your own posts; comment **edit** only for the comment owner,
comment **delete** for the comment owner or the post owner (matches the API rules).

## Architecture

```
src/app
├── core
│   ├── api.config.ts          base URL, storage keys, page size
│   ├── models/                TypeScript interfaces (API envelope, User, Post, Comment)
│   ├── services/              auth, posts, comments, users, toast, confirm
│   ├── interceptors/          auth.interceptor.ts — adds Bearer token, logs out on 401
│   ├── guards/                authGuard (protected pages), guestGuard (login/register)
│   └── utils/                 response normalizers + API error message helper
├── shared
│   ├── components/            navbar, post-card, post-list, post-form, comment-item,
│   │                          avatar, icon, password-field, toast-container, confirm-dialog
│   ├── directives/            infinite-scroll
│   ├── pipes/                 time-ago
│   └── validators.ts          password strength, match, min age
└── pages/                     login, register, home, post-details, profile,
                               create-post, edit-post, change-password, not-found
```

- Every page is lazy-loaded; route params bind straight to component inputs.
- Auth token: stored in `localStorage` and sent as `Authorization: Bearer <token>` (the API uses bearer tokens,
  not cookies). Expired JWTs are cleared on startup; any `401` from a protected call logs the user out.
- Change password replaces the stored token with the refreshed one the API returns.
- Images are sent as `multipart/form-data` (`image` for posts/comments, `photo` for profile photo);
  auth endpoints use JSON.

## Notes / API limitations

- The public Postman collection has **no saved example responses**, so the response field names
  (`data.posts`, `data.post`, `data.comments`, `data.token`, `data.user`, `meta.pagination`, `commentCreator`…)
  were confirmed from existing clients of this API. `core/utils/normalize.ts` maps responses defensively in case a
  field is missing.
- Removing an image when editing a post sends `removeImage=true`; the docs say images can be removed but don't name
  the field. If the server ignores it, the text update still works.
- The service is free for testing and education (per the API home page), so it may be slow or rate-limited.
