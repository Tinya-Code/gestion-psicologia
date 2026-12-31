# Gestión Terapéutica (`gestor-licenciadas`)

Clinical management panel and print-ready dossier suite built on **Angular 22**, **Tailwind CSS v4**, **`@tinya-code/gas-admin-ui`**, **`@tinya-code/gas-admin`** (Google Apps Script + Google Sheets), and **`@tinya-code/doc-engine`**.

## Roles

- **Directora Clínica (`admin`):** full visibility across therapists, patients, packages, sessions, supervision (`observation` + `feedback`), and staff management (cannot see or create `superadmin`).
- **Licenciada (`staff`):** sees only her assigned patients, packages, sessions, evolutions, family records, recommendations, and audit history; receives read-only Direction `feedback` & `observation` with real-time in-app/push notifications.
- **Super Admin (`superadmin`):** unrestricted system access.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in `API_URL` and `FIREBASE__*` keys (`angular-env-generator` runs automatically on `prestart`, `prebuild`, and `pretest`).
3. Start the Angular dev server:
   ```bash
   npm start
   ```

## Safe Live Preview with `@tinya-code/flow-studio` (Mock Mode)

Inspect and walk through the **real running app** side-by-side with the interactive flow map using sandboxed seed data (**zero writes to production Sheets or Firebase**):

```bash
node ../flow-studio/bin/tinya-flow.js dev . --port 4400 --url http://localhost:4200 --open
```

## Backend Commands (Google Apps Script)

```bash
npm run api:build    # Bundle api/tinya/.generated/Code.js
npm run api:push     # Build + clasp push --force
npm run api:deploy   # Push + clasp deploy to Web App
npm run api:migrate  # Run non-destructive system.setup + packages backfill
```

## Key Architecture Notes

- **Persistent Auth (no mid-session logout):** `AppFirebaseAuthAdapter.waitForIdToken()` restores sessions silently from Firebase IndexedDB (`authStateReady()`), and `idleTimeoutMinutes` is set to `0`.
- **Notifications:** triggered declaratively in `api/tinya/schemas/sessions.schema.js` for **both** `feedback` (`session.feedback`) and `observation` (`session.observation`), delivered via the `system_notifications` sheet and optional FCM push.
- **Design System:** see [DESIGN.md](./DESIGN.md) (**Azul Cielo / Petrol Limpio** — Light `#0369a1` / Dark `#38bdf8` on graphite-slate `#111827–#1f2d44`).
- **Declarative PDFs:** `src/app/documents/patient-dossier.doc.ts` and `patient-session-plan.doc.ts` rendered via `@tinya-code/doc-engine` with self-hosted `Inter` TTF fonts.
- **Tour & App Install:** role-scoped onboarding (`src/app/schemas/tour.config.ts`) finishes on the notification bell explaining alerts and browser PWA installation (the sidebar install button is intentionally disabled).
