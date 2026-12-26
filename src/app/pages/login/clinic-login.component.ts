import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  ApiError,
  AuthService,
  getAuth,
  getBrand,
  getSupport,
  resolveSupportHref,
} from '@tinya-code/gas-admin-ui';

const LOGIN_PATH = '/login';

/**
 * Pantalla de acceso Google-only con estética serena orientada a equipos de
 * psicología y terapia. Reutiliza los servicios y contratos de `gas-admin-ui`.
 */
@Component({
  selector: 'app-clinic-login',
  template: `
    <main class="grid min-h-[100dvh] grid-cols-1 bg-[#f4f7f9] lg:grid-cols-12">
      <!-- Panel editorial con atmósfera de calma clínica -->
      <section
        aria-label="Presentación de la plataforma"
        class="relative hidden overflow-hidden bg-gradient-to-br from-[#0e2a4d] via-[#154563] to-[#1e6466] p-12 text-white lg:col-span-7 lg:flex lg:flex-col lg:justify-between xl:p-16"
      >
        <!-- Formas orgánicas difuminadas -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-[#4ca39e]/20 blur-3xl"
        ></div>
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-[#5b9bd5]/15 blur-3xl"
        ></div>

        <!-- Líneas orgánicas sutiles -->
        <svg
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
          viewBox="0 0 800 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-80 260C120 180 260 360 460 280C660 200 760 90 920 150"
            stroke="white"
            stroke-width="1.5"
          />
          <path
            d="M-100 390C110 310 270 500 490 410C710 320 790 210 940 270"
            stroke="white"
            stroke-width="1.2"
          />
          <path
            d="M-60 560C160 470 300 660 520 570C740 480 820 390 960 460"
            stroke="white"
            stroke-width="1"
          />
          <circle cx="620" cy="220" r="140" stroke="white" stroke-width="0.9" />
          <circle cx="620" cy="220" r="195" stroke="white" stroke-width="0.6" />
        </svg>

        <div class="relative z-10 flex items-center gap-3">
          <div
            class="flex size-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 backdrop-blur-sm"
            aria-hidden="true"
          >
            <svg class="size-5 text-white" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 20c4.4 0 8-3.6 8-8 0-3.7-2.5-6.8-6-7.7-.5 2.4-2.2 4.3-4.6 5.1C6.8 10.2 5 12.6 5 15.4 5 18 7.9 20 12 20Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12 20v-6.5c0-1.4.8-2.7 2-3.3"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <span class="text-sm font-medium tracking-wide text-white/90">
            {{ brand().name }}
          </span>
        </div>

        <div class="relative z-10 max-w-xl">
          <span
            class="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-teal-50 backdrop-blur-sm"
          >
            Espacio clínico confidencial
          </span>
          <h2 class="mt-6 font-display text-4xl leading-tight font-semibold tracking-tight text-white xl:text-[2.75rem]">
            Acompañamiento terapéutico con claridad y calma
          </h2>
          <p class="mt-4 text-base leading-relaxed text-slate-100/85">
            Organiza fichas clínicas, sesiones y seguimiento evolutivo en un entorno diseñado para
            profesionales de la salud mental.
          </p>
        </div>

        <ul class="relative z-10 grid grid-cols-1 gap-4 text-sm text-slate-100/90 sm:grid-cols-3">
          <li class="flex items-start gap-2.5">
            <svg
              aria-hidden="true"
              class="mt-0.5 size-4 shrink-0 text-teal-200"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
            </svg>
            <span>Privacidad por especialista</span>
          </li>
          <li class="flex items-start gap-2.5">
            <svg
              aria-hidden="true"
              class="mt-0.5 size-4 shrink-0 text-teal-200"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M9 5h6M9 9h6M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
            <span>Historial clínico estructurado</span>
          </li>
          <li class="flex items-start gap-2.5">
            <svg
              aria-hidden="true"
              class="mt-0.5 size-4 shrink-0 text-teal-200"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="m9 12 2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>Acceso verificado con Google</span>
          </li>
        </ul>
      </section>

      <!-- Columna de autenticación -->
      <section class="relative flex flex-col items-center justify-center px-6 py-12 lg:col-span-5">
        <!-- Encabezado compacto solo visible en móvil -->
        <div
          class="mb-8 flex w-full max-w-sm items-center gap-3 rounded-2xl bg-gradient-to-r from-[#0e2a4d] to-[#1e6466] px-5 py-4 text-white shadow-sm lg:hidden"
        >
          <div
            class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"
            aria-hidden="true"
          >
            <svg class="size-5 text-white" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 20c4.4 0 8-3.6 8-8 0-3.7-2.5-6.8-6-7.7-.5 2.4-2.2 4.3-4.6 5.1C6.8 10.2 5 12.6 5 15.4 5 18 7.9 20 12 20Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold">{{ brand().name }}</p>
            <p class="text-xs text-teal-50/85">Espacio clínico confidencial</p>
          </div>
        </div>

        <div class="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <div class="flex flex-col items-center text-center">
            <div
              class="flex size-12 items-center justify-center rounded-2xl bg-[#eaf3f3] text-[#15525b]"
              aria-hidden="true"
            >
              @if (brand().logoUrl; as logo) {
                <img [src]="logo" [alt]="brand().name" class="size-8 rounded object-contain" />
              } @else {
                <svg class="size-6" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 20c4.4 0 8-3.6 8-8 0-3.7-2.5-6.8-6-7.7-.5 2.4-2.2 4.3-4.6 5.1C6.8 10.2 5 12.6 5 15.4 5 18 7.9 20 12 20Z"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M12 20v-6.5c0-1.4.8-2.7 2-3.3"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                  />
                </svg>
              }
            </div>

            <h1 class="mt-4 font-display text-2xl font-semibold tracking-tight text-slate-900">
              {{ brand().name }}
            </h1>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">
              Inicia sesión con tu cuenta autorizada de Google
            </p>
          </div>

          <button
            type="button"
            id="btn-login-google"
            [disabled]="loading()"
            (click)="loginWithGoogle()"
            class="mt-7 flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#154563] disabled:cursor-not-allowed disabled:opacity-60"
          >
            @if (loading()) {
              <span
                aria-hidden="true"
                class="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#154563]"
              ></span>
              <span>Conectando con Google...</span>
            } @else {
              <svg aria-hidden="true" class="size-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
                />
              </svg>
              <span>Continuar con Google</span>
            }
          </button>

          @if (error(); as message) {
            <p
              role="alert"
              class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {{ message }}
            </p>
          }

          <p class="mt-5 text-center text-xs leading-relaxed text-slate-500">
            Solo las cuentas habilitadas por la dirección clínica pueden acceder al panel.
          </p>

          @if (supportHref(); as href) {
            <div class="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
              <span>¿Necesitas ayuda para ingresar?</span>
              <a
                [href]="href"
                target="_blank"
                rel="noopener noreferrer"
                class="ml-1 font-medium text-[#15525b] underline-offset-2 hover:text-[#0e2a4d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#154563]"
              >
                Escribir a soporte
              </a>
            </div>
          }
        </div>
      </section>
    </main>
  `,
})
export class ClinicLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly brand = computed(() => getBrand());
  readonly supportHref = computed(() => resolveSupportHref(getSupport()));
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);

  loginWithGoogle(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.auth.loginWithGoogle().subscribe({
      next: (user) => {
        this.loading.set(false);
        this.goAfterLogin(user.role ?? '');
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(
          err instanceof ApiError && err.message !== ''
            ? err.message
            : err instanceof Error && err.message !== ''
              ? err.message
              : 'No se pudo iniciar sesión con Google.',
        );
      },
    });
  }

  private goAfterLogin(role = ''): void {
    const schema = getAuth();
    if (!schema) return;
    const previous = this.auth.consumeReturnUrl();
    const fallback = schema.redirectAfterLogin;
    const policy = typeof fallback === 'function' ? fallback({ role }) : fallback;
    const target =
      previous !== null && previous !== '' && !previous.startsWith(LOGIN_PATH)
        ? previous
        : policy;
    void this.router.navigateByUrl(target).catch(() => undefined);
  }
}
