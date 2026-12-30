import { defineDocument } from '@tinya-code/doc-engine';

import { clinicalLayout } from './clinical.layout';

export const patientSessionPlanDoc = defineDocument({
  id: 'patient-session-plan',
  extends: clinicalLayout,
  body: [
    {
      kind: 'title',
      text: 'Plan de Sesiones',
      subtitle: '{record.fullName} · {record.activePackageLabel}',
      divider: false,
    },
    {
      kind: 'kv',
      columns: 2,
      variant: 'panel',
      items: [
        { label: 'Paciente', value: '{record.fullName}' },
        { label: 'Terapia', value: '{record.therapyType}' },
        { label: 'Paquete activo', value: '{record.activePackageLabel}' },
        { label: 'Avance del plan', value: '{record.packageProgress}' },
      ],
    },
    {
      kind: 'callout',
      title: 'Objetivo general',
      text: '{record.generalGoal}',
      tone: 'primary',
      keepTogether: true,
    },
    {
      kind: 'section',
      title: 'Cronograma y actividades',
      children: [
        {
          kind: 'table',
          source: 'related.sessions',
          repeatHeader: true,
          striped: true,
          compact: true,
          emptyText: 'Sin sesiones planificadas.',
          columns: [
            { header: 'Paq.', field: 'packageLabel', width: '62pt' },
            { header: 'N°', field: 'sessionNumber', width: '24pt', align: 'center' },
            { header: 'Fecha', field: 'sessionDate', width: '58pt', format: 'date' },
            { header: 'Horario', template: '{startTime} – {endTime}', width: '68pt', align: 'center' },
            { header: 'Tema', field: 'topic', width: '98pt' },
            { header: 'Actividad', field: 'activity', width: '*' },
            {
              header: 'Estado',
              field: 'status',
              width: '74pt',
              align: 'center',
              format: 'badge',
              toneMap: {
                Asistió: 'success',
                Pendiente: 'warning',
                Reprogramada: 'primary',
                Faltó: 'danger',
              },
            },
          ],
        },
      ],
    },
    {
      kind: 'spacer',
      height: 16,
    },
    {
      kind: 'signature',
      keepTogether: true,
      align: 'right',
      label: 'Licenciada responsable',
      name: '{resolved.therapistId}',
      date: 'Emitido el {today}',
    },
  ],
});
