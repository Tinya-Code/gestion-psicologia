import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import type {
  PushForegroundPayload,
  PushNotificationAdapter,
  PushPermissionState,
} from '@tinya-code/gas-admin-ui';

import { environment } from '../../environments/environment';

const PUSH_SW_URL = '/firebase-messaging-sw.js';
const PUSH_SW_SCOPE = '/firebase-cloud-messaging-push-scope';

/**
 * Firebase Cloud Messaging adapter for `@tinya-code/gas-admin-ui`.
 * Uses lazy dynamic import of `firebase/messaging` to keep the initial bundle
 * lean and avoid SSR/jsdom errors when Messaging APIs are absent.
 */
export class AppFirebasePushAdapter implements PushNotificationAdapter {
  private readonly vapidKey = String(
    (environment.firebase as { vapidKey?: string }).vapidKey ?? '',
  ).trim();

  private hasValidVapidKey(): boolean {
    return this.vapidKey.length > 0 && !this.vapidKey.startsWith('REPLACE_WITH_');
  }

  private getApp(): FirebaseApp {
    return getApps().length > 0 ? getApps()[0] : initializeApp(environment.firebase);
  }

  async isSupported(): Promise<boolean> {
    if (!this.hasValidVapidKey()) return false;
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      return false;
    }
    try {
      const { isSupported } = await import('firebase/messaging');
      return await isSupported();
    } catch {
      return false;
    }
  }

  getPermission(): PushPermissionState {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  private async ensureServiceWorker(): Promise<ServiceWorkerRegistration> {
    return navigator.serviceWorker.register(PUSH_SW_URL, { scope: PUSH_SW_SCOPE });
  }

  async requestPermissionAndToken(): Promise<string | null> {
    if (!(await this.isSupported())) return null;
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const [{ getMessaging, getToken }, registration] = await Promise.all([
      import('firebase/messaging'),
      this.ensureServiceWorker(),
    ]);
    const messaging = getMessaging(this.getApp());
    const token = await getToken(messaging, {
      vapidKey: this.vapidKey,
      serviceWorkerRegistration: registration,
    });
    return token || null;
  }

  async getExistingToken(): Promise<string | null> {
    if (this.getPermission() !== 'granted' || !(await this.isSupported())) return null;
    const [{ getMessaging, getToken }, registration] = await Promise.all([
      import('firebase/messaging'),
      this.ensureServiceWorker(),
    ]);
    const messaging = getMessaging(this.getApp());
    const token = await getToken(messaging, {
      vapidKey: this.vapidKey,
      serviceWorkerRegistration: registration,
    });
    return token || null;
  }

  async deleteToken(): Promise<void> {
    if (!(await this.isSupported())) return;
    const { getMessaging, deleteToken } = await import('firebase/messaging');
    const messaging = getMessaging(this.getApp());
    await deleteToken(messaging);
  }

  onForegroundMessage(handler: (payload: PushForegroundPayload) => void): () => void {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void this.isSupported().then(async (supported) => {
      if (!supported || !active) return;
      const { getMessaging, onMessage } = await import('firebase/messaging');
      if (!active) return;
      const messaging = getMessaging(this.getApp());
      unsubscribe = onMessage(messaging, (payload) => {
        handler({
          title: payload.notification?.title ?? payload.data?.['title'],
          body: payload.notification?.body ?? payload.data?.['body'],
          link: payload.data?.['link'],
          data: payload.data,
        });
      });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }
}
