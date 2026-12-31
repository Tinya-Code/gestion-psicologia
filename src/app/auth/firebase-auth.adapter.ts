import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import type { FirebaseAuthAdapter } from '@tinya-code/gas-admin-ui';

import { environment } from '../../environments/environment';

/**
 * Adapter de Firebase Auth para `gas-admin-ui`.
 * Inicializa solo Auth (evita fallos de Analytics en entornos sin DOM completo).
 */
export class AppFirebaseAuthAdapter implements FirebaseAuthAdapter {
  private authInstance: Auth | null = null;

  private auth(): Auth {
    if (this.authInstance) {
      return this.authInstance;
    }
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(environment.firebase);
    this.authInstance = getAuth(app);
    return this.authInstance;
  }

  async signInWithGoogle(): Promise<string> {
    const cred = await signInWithPopup(this.auth(), new GoogleAuthProvider());
    return cred.user.getIdToken();
  }

  async signInWithEmailAndPassword(email: string, password: string): Promise<string> {
    const cred = await signInWithEmailAndPassword(this.auth(), email, password);
    return cred.user.getIdToken();
  }

  async signOut(): Promise<void> {
    await signOut(this.auth());
  }

  async getIdToken(): Promise<string> {
    const user = this.auth().currentUser;
    if (!user) {
      throw new Error('No hay sesión activa en Firebase');
    }
    return user.getIdToken(true);
  }

  async waitForIdToken(): Promise<string | null> {
    const auth = this.auth();
    await auth.authStateReady();
    if (!auth.currentUser) {
      return null;
    }
    return auth.currentUser.getIdToken();
  }
}
