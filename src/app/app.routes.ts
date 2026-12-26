import type { Routes } from '@angular/router';
import { authGuard, shellRoutes } from '@tinya-code/gas-admin-ui';

import { schemas } from './schemas/registry';

const firstResource = schemas[0]?.id || 'dashboard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: firstResource },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/clinic-login.component').then((m) => m.ClinicLoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadChildren: () => shellRoutes,
  },
  { path: '**', redirectTo: firstResource },
];
