import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import {
  API_URL,
  provideDocumentAdapter,
  provideFirebaseAdapter,
  provideGasAdmin,
  providePushAdapter,
} from '@tinya-code/gas-admin-ui';

import { environment } from '../environments/environment';
import { AppFirebaseAuthAdapter } from './auth/firebase-auth.adapter';
import { AppFirebasePushAdapter } from './auth/firebase-push.adapter';
import { AppDocumentRendererAdapter } from './documents/document-renderer.adapter';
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
      idleTimeoutMinutes: 30,
      brand: {
        name: environment.appName || 'Gestión Terapéutica',
        logoUrl: '/icons/icon-192x192.png',
      },
      support: {
        whatsapp: '51924932128',
        message: 'Hola, necesito soporte con el panel de gestión terapéutica.',
        label: 'Soporte',
        description: 'Escribir a soporte técnico por WhatsApp',
        placement: 'sidebar',
      },
      tour: CLINIC_TOUR,
      pwaInstall: {
        enabled: true,
        label: 'Instalar app',
        description: 'Instalar la aplicación en este dispositivo',
        placement: 'sidebar',
      },
      notifications: {
        enabled: true,
        pollIntervalSeconds: 60,
        push: {
          enabled: true,
          enableLabel: 'Activar alertas en este dispositivo',
        },
        placement: 'topbar',
      },
    }),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideFirebaseAdapter(new AppFirebaseAuthAdapter()),
    providePushAdapter(new AppFirebasePushAdapter()),
    provideDocumentAdapter(new AppDocumentRendererAdapter()),
    { provide: API_URL, useValue: environment.apiUrl },
  ],
};
