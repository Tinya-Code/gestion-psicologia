import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  API_URL,
  provideFirebaseAdapter,
  provideGasAdmin,
} from '@tinya-code/gas-admin-ui';

import { environment } from '../environments/environment';
import { AppFirebaseAuthAdapter } from './auth/firebase-auth.adapter';
import { routes } from './app.routes';
import { authSchema, RBAC_MANIFEST, schemas } from './schemas/registry';
import { CLINIC_TOUR } from './schemas/tour.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideGasAdmin({
      schemas,
      auth: authSchema,
      rbac: RBAC_MANIFEST,
      driver: 'gas',
      locale: 'es-PE',
      brand: { name: environment.appName || 'Gestión Terapéutica' },
      support: {
        whatsapp: '51924932128',
        message: 'Hola, necesito soporte con el panel de gestión terapéutica.',
        label: 'Soporte',
        description: 'Escribir a soporte técnico por WhatsApp',
        placement: 'sidebar',
      },
      tour: CLINIC_TOUR,
    }),
    provideFirebaseAdapter(new AppFirebaseAuthAdapter()),
    { provide: API_URL, useValue: environment.apiUrl },
  ],
};
