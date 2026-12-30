import { defineLayout } from '@tinya-code/doc-engine';

/** Shared A4 clinical 2-zone letterhead and footer inherited by all clinical PDF reports. */
export const clinicalLayout = defineLayout({
  page: { size: 'A4', margins: [40, 42, 42, 42] },
  theme: {
    preset: 'clinical',
    primary: '#123B70',
    fontFamily: 'Inter',
    fontSize: 9.2,
    lineHeight: 1.42,
    radius: 6,
    spacing: 14,
  },
  header: {
    kind: 'letterhead',
    logo: '/icons/icon-192x192.png',
    logoWidth: 32,
    logoHeight: 32,
    title: '{brand.name}',
    subtitle: 'Centro de Terapias',
    meta: ['Documento clínico confidencial', 'Emitido el {today}'],
    divider: true,
  },
  footer: {
    left: '{brand.name} · Uso confidencial',
    right: 'Página {page} de {pages}',
    divider: true,
  },
});
