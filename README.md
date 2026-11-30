# Pulse — Angular Social Media App

A social media web app built with **Angular 22** (standalone components, signals, zoneless) on top of the
**Route Posts API** — `https://route-posts.routemisr.com`.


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

