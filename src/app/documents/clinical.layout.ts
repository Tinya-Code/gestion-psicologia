import { defineLayout } from '@tinya-code/doc-engine';

/** Shared A4 clinical letterhead and footer inherited by all clinical PDF reports. */
export const clinicalLayout = defineLayout({
  page: { size: 'A4', margins: [28, 30, 28, 30] },
  theme: {
    preset: 'clinical',
    primary: '#1F6FEB',
    fontSize: 9,
    lineHeight: 1.38,
  },
  header: {
    kind: 'letterhead',
    title: '{brand.name}',
    subtitle: 'Documento clínico confidencial',
    divider: true,
  },
  footer: {
    left: 'Generado el {today} por {user.name}',
    right: 'Página {page} de {pages}',
    divider: true,
  },
});
