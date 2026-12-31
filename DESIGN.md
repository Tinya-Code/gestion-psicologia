---
name: "Gestión Terapéutica"
description: "Calm, mobile-friendly clinical operations panel and print-ready dossier suite built on @tinya-code/gas-admin-ui."
colors:
  primary: "#0369a1"
  primary-hover: "#075985"
  primary-soft: "#e0f2fe"
  primary-dark: "#38bdf8"
  on-primary: "#ffffff"
  on-primary-dark: "#0b1220"
  clinic-teal: "#0f766e"
  clinic-teal-dark: "#2dd4bf"
  accent: "#0284c7"
  surface-canvas: "#ffffff"
  surface-raised: "#f6f9fc"
  surface-subtle: "#edf3f8"
  border-clinical: "#dce6f0"
  surface-dark-canvas: "#111827"
  surface-dark-raised: "#172133"
  surface-dark-subtle: "#1f2d44"
  border-dark: "#26354d"
  text-primary: "#0f172a"
  text-secondary: "#334155"
  text-muted: "#475569"
  status-attended: "#0f766e"
  status-pending: "#b45309"
  status-rescheduled: "#0369a1"
  status-missed: "#c0392b"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.2
  page:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.333
  section:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.333
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.429
  help:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  control: "10px"
  overlay: "14px"
  card: "16px"
  pill: "9999px"
spacing:
  cell-x: "16px"
  cell-y: "14px"
  control-x: "14px"
  control-y: "10px"
  panel: "20px"
components:
  login-google-button:
    backgroundColor: "{colors.surface-canvas}"
    textColor: "{colors.text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  clinical-card:
    backgroundColor: "{colors.surface-canvas}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.card}"
    padding: "20px"
  status-attended-badge:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.status-attended}"
    typography: "{typography.help}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  status-pending-badge:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.status-pending}"
    typography: "{typography.help}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
---

# Design System: Gestión Terapéutica

## Overview

**Creative North Star: "The Calm Clinical Desk"**

Gestión Terapéutica is the Layer 2 domain identity layered directly on top of the white-label engine contract in `@tinya-code/gas-admin-ui/DESIGN.md`. It serves speech, behavior, occupational, learning, and psychology specialists who plan weekly therapy sessions from phones and tablets on Saturdays, alongside a Clinical Director who supervises progress and leaves structured feedback from desktop.

Rather than feeling sterile or bureaucratic like legacy hospital software, the interface pairs calm, cool-tinted clinical surfaces (`#F4F7FB` / `#EAF0F7`) with trustworthy institutional navy (`#123B70`) and restrained therapeutic teal (`#1E6466`) reserved strictly for identity atmosphere on the login view. Every operational invariant—WCAG AA contrast, keyboard navigation, reduced-motion safety, clean edges, and tabular numerals—is inherited intact from Layer 1.

The same visual grammar extends onto paper through `@tinya-code/doc-engine@0.2.0`: PDF dossiers and session plans mirror `#123B70`, static embedded `Inter` TTF fonts, unified metadata panels, and the institutional mark so exported files look like authentic clinical records.

**Key Characteristics:**
- Inherits all accessibility, motion, and clean-edge invariants from `@tinya-code/gas-admin-ui`
- Cool, calm surface progression anchored by Clinical Navy (`#123B70`)
- Single-purpose therapeutic teal (`#1E6466`) confined to the login atmosphere
- Friendly rounded controls (`10px`) and comfortable density built for Saturday mobile/tablet planning
- Strict screen-to-paper continuity using embedded `Inter` TTF fonts and 2-zone PDF letterheads

## Colors

A serene, cool-neutral clinical palette derived from Layer 1 `@theme default` tokens via `src/styles/theme.css`.

### Primary
- **Clinical Navy** (#123b70): Brand accent for primary buttons, active navigation, focus rings, and PDF section titles (`--color-primary`, >10:1 contrast with white).
- **On Primary** (#ffffff): High-contrast ink on solid Clinical Navy actions.

### Secondary
- **Therapeutic Teal** (#1e6466): Atmospheric brand accent reserved exclusively for the editorial gradient panel on the login screen (`--color-clinic-teal`). Never used on operational buttons or status badges.
- **Cerulean Link** (#28639e): Secondary accent and `Reprogramada` status tone (`--color-accent`, `--color-info`).

### Neutral
- **Pure Sheet** (#ffffff): Primary cards, form surfaces, and PDF paper canvas (`--color-surface`).
- **Mist Backdrop** (#f4f7fb): Quiet cool-tinted app canvas (`--color-surface-raised`).
- **Calm Slate Wash** (#eaf0f7): Hover surfaces and secondary grouping fills (`--color-surface-subtle`).
- **Hairline Ice** (#dce5f0): Soft 1px borders and PDF table dividers (`--color-border`).
- **Clinical Ink / Secondary / Muted** (#0f172a, #334155, #475569): Readable dark slate hierarchy inherited from Layer 1.

### Semantic
- **Asistió / Success** (#21845d): Completed attendance and positive package status.
- **Pendiente / Warning** (#a86b12): Upcoming sessions or items awaiting planning/feedback.
- **Reprogramada / Info** (#28639e): Rescheduled session preserving sequence order.
- **Faltó / Danger** (#c0392b): Missed session, destructive actions, and auth errors.

### Named Rules
**The Clinical Calm Rule.** Keep 90% of authenticated screens on `#FFFFFF` and `#F4F7FB`; reserve solid `#123B70` for primary actions and active navigation so patient goals and director feedback carry visual focus.
**The Teal Atmosphere Rule.** Keep Therapeutic Teal (`#1E6466`) exclusively inside the login brand canvas so it never competes with operational status colors or primary CTAs.

## Typography

**UI, Display & Print Font:** Inter (weights 400, 500, 600, 700), loaded via `<link>` with `display=swap` in `src/index.html` for the web panel and embedded as static subsetted TTFs (`public/fonts/Inter-{Regular,Bold,Italic}.ttf`) for offline PWA caching and vector PDF generation.

### Hierarchy
- **Login Headline** (600, 2.25rem / 36px, line-height 1.2): Editorial welcome statement on desktop sign-in.
- **Page Title** (600, 1.5rem / 24px, line-height 1.333): Resource headings (Pacientes, Paquetes, Sesiones y Supervisión).
- **Section Title** (600, 1.125rem / 18px, line-height 1.333): Form sections, overlays, and supervision blocks.
- **Body** (400, 0.875rem / 14px, line-height 1.45): Clinical notes, objectives, and activity plans.
- **Label** (500, 0.875rem / 14px, line-height 1.429): Form controls, navigation links, and buttons.
- **Help** (400, 0.75rem / 12px, line-height 1.5): Hints, timestamps, and badge copy.

## Layout

Inherits the structural responsive shell of `@tinya-code/gas-admin-ui` using **comfortable** default density (`cell-x: 16px`, `cell-y: 14px`, `control-x: 14px`, `control-y: 10px`, `panel: 20px`) tailored for mobile and tablet ergonomics.

- **Authentication Screen:** Split 12-column desktop layout (7 columns calm editorial panel / 5 columns Google-only sign-in card) collapsing cleanly into a compact gradient header + sign-in card on mobile with `env(safe-area-inset-top)`.
- **Clinical Workspace:** Sidebar navigation adapts labels and routes by RBAC role (`super_admin`, `director`, `therapist`). Tables switch to stacked cards below `1024px`.
- **Printed Documents (`A4`):** `595 × 842 pt` with `[40, 42, 42, 42]` margins, 2-zone `letterhead` (brand mark + name left, confidentiality notice + date right), and running page footer (`Página X de Y`).

## Elevation & Depth

Flat tonal hierarchy at rest (`#FFFFFF` cards sitting cleanly on `#F4F7FB` backdrop with `1px` `#DCE5F0` borders). Drop shadows appear strictly on floating dialogs, dropdown menus, toasts, and the login card.

### Shadow Vocabulary
- **Resting surfaces** (`none`): Patient cards, schedule grids, session tables, and supervision panels.
- **Floating surfaces** (`shadow-sm` on login card, `shadow-lg` on menus/toasts, `shadow-2xl` on dialogs/drawers): Elevated chrome over `--color-scrim`.

## Shapes

Turns Layer 6 engine geometry knobs slightly softer to convey warmth and approachability while staying crisp for dense scheduling grids:

- **Control Radius** (`--radius-control: 10px`): Buttons, Google sign-in trigger, inputs, selects, and calendar event pills.
- **Overlay Radius** (`--radius-overlay: 14px`): Modals, mobile row cards, error alerts, and logo badges.
- **Card Radius** (`--radius-card: 16px`): Patient/session panels, desktop tables, login card, and mobile banner.
- **Pill Radius** (`--radius-pill: 9999px`): Attendance badges, active nav pills, and circular utility triggers.

### Named Rules
**The Paper-Screen Continuity Rule.** Printed PDFs share the app's rounded panel feel (`radius: 6pt`), `#123B70` accent, `Inter` typography, and institutional mark (`/icons/icon-192x192.png`) with zero sharp bars overlapping curved corners.

## Components

- **Google-Only Sign-In (`app-clinic-login`):** Uses semantic light/dark tokens, `44px` minimum height Google button, institutional logo mark, inline error alert (`bg-danger-soft` / `text-danger-text`), and direct WhatsApp support link.
- **Clinical Dossier & Session Plan PDFs (`src/app/documents/`):** Built on `clinicalLayout`, featuring a 2-zone `letterhead` with brand logo, `title` with `divider: false`, unified `kv` `variant: 'panel'` patient sheet, inset-bar `callout` for patient goal, dot-labeled `kpiRow`, bordered tables with uppercase headers and optically centered badges, and `keepTogether` signature block.
- **Attendance Status Badges:** Color-coded consistently across table columns, calendar pills, and PDF exports (`Asistió` green, `Pendiente` amber, `Reprogramada` cerulean, `Faltó` red).

## Do's and Don'ts

### Do:
- **Do** express all app-level styling through `src/styles/theme.css` tokens so dark mode (`:root[data-theme='dark']`) works automatically across every route including login.
- **Do** embed static `Inter` TTF fonts from `public/fonts/` in `AppDocumentRendererAdapter` so printed PDFs match the web UI and preserve `·`, `–`, and `—`.
- **Do** include the brand logo (`/icons/icon-192x192.png`) in both `appConfig.brand` and `clinicalLayout.header`.
- **Do** visually inspect rendered PDF pages at high resolution via `tinya-doc-design` before shipping document template changes.

### Don't:
- **Don't** hardcode raw Tailwind slate/white/red utilities inside custom pages like login—use `--color-surface*`, `--color-text*`, `--color-border*`, and `--color-danger-*`.
- **Don't** re-introduce eyebrow pill kickers or decorative `blur-3xl` glow blobs on operational or sign-in screens.
- **Don't** fork `@tinya-code/gas-admin-ui` components for clinic-specific styling; dial tokens in `theme.css` or propose generic engine enhancements instead.
- **Don't** allow `title.divider: true` underneath a `letterhead` that already draws a divider.
