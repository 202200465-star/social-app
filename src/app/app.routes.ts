import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], title: 'Log in · Pulse',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent) },
  { path: 'register', canActivate: [guestGuard], title: 'Sign up · Pulse',
    loadComponent: () => import('./pages/register/register.component').then((m) => m.RegisterComponent) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', title: 'Home · Pulse',
        loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent) },
      { path: 'posts/new', title: 'Create post · Pulse',
        loadComponent: () => import('./pages/create-post/create-post.component').then((m) => m.CreatePostComponent) },
      { path: 'posts/:id/edit', title: 'Edit post · Pulse',
        loadComponent: () => import('./pages/edit-post/edit-post.component').then((m) => m.EditPostComponent) },
      { path: 'posts/:id', title: 'Post · Pulse',
        loadComponent: () => import('./pages/post-details/post-details.component').then((m) => m.PostDetailsComponent) },
      { path: 'profile', title: 'My profile · Pulse',
        loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent) },
      { path: 'profile/:id', title: 'Profile · Pulse',
        loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent) },
      { path: 'change-password', title: 'Change password · Pulse',
        loadComponent: () => import('./pages/change-password/change-password.component').then((m) => m.ChangePasswordComponent) },
    ],
  },
  { path: '**', title: 'Not found · Pulse',
    loadComponent: () => import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
