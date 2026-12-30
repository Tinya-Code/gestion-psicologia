import { defineDocument } from '@tinya-code/doc-engine';

import { clinicalLayout } from './clinical.layout';

export const patientDossierDoc = defineDocument({
  id: 'patient-dossier',
  extends: clinicalLayout,
  body: [
    {
      kind: 'title',
      text: 'Ficha Clínica Integral',
      subtitle: '{record.fullName} · {record.therapyType}',
      divider: false,
    },
    {
      kind: 'kv',
      columns: 2,
      variant: 'panel',
      items: [
        { label: 'Paciente', value: '{record.fullName}' },
        { label: 'Fecha de nacimiento', value: '{record.birthDate}', format: 'date' },
        { label: 'Edad / Etapa', value: '{record.ageStage}' },
        { label: 'Tipo de terapia', value: '{record.therapyType}' },
        { label: 'Licenciada responsable', value: '{resolved.therapistId}' },
        { label: 'Paquete activo', value: '{record.activePackageLabel}' },
        { label: 'Avance del plan', value: '{record.packageProgress}' },
        { label: 'Frecuencia semanal', value: '{record.weeklyFrequency}' },
        { label: 'Diagnóstico o motivo de consulta', value: '{record.diagnosis}', span: 2 },
      ],
    },
    {
      kind: 'callout',
      title: 'Objetivo general del paciente',
      text: '{record.generalGoal}',
      tone: 'primary',
      keepTogether: true,
    },
    {
      kind: 'kpiRow',
      keepTogether: true,
      items: [
        { label: 'Paquetes', value: '{related.packages.length}', tone: 'primary' },
        { label: 'Sesiones registradas', value: '{related.sessions.length}', tone: 'success' },
        { label: 'Evoluciones', value: '{related.evolutions.length}', tone: 'neutral' },
      ],
    },
    {
      kind: 'section',
      title: 'Paquetes',
      children: [
        {
          kind: 'table',
          source: 'related.packages',
          repeatHeader: true,
          striped: true,
          compact: true,
          emptyText: 'Sin paquetes registrados.',
          columns: [
            { header: 'Paquete', field: 'label', width: '*' },
            { header: 'Inicio', field: 'startDate', width: '74pt', format: 'date' },
            { header: 'Avance', field: 'progress', width: '82pt' },
            {
              header: 'Estado',
              field: 'status',
              width: '84pt',
              align: 'center',
              format: 'badge',
              toneMap: {
                Activo: 'primary',
                Completado: 'success',
                Cancelado: 'danger',
              },
            },
          ],
        },
      ],
    },
    {
      kind: 'section',
      title: 'Plan y asistencia de sesiones',
      children: [
        {
          kind: 'table',
          source: 'related.sessions',
          repeatHeader: true,
          striped: true,
          compact: true,
          emptyText: 'Sin sesiones registradas.',
          columns: [
            { header: 'Paquete', field: 'packageLabel', width: '62pt' },
            { header: 'N°', field: 'sessionNumber', width: '28pt', align: 'center' },
            { header: 'Fecha', field: 'sessionDate', width: '62pt', format: 'date' },
            { header: 'Horario', template: '{startTime} – {endTime}', width: '72pt', align: 'center' },
            { header: 'Tema', field: 'topic', width: '*' },
            {
              header: 'Estado',
              field: 'status',
              width: '78pt',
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
      kind: 'section',
      title: 'Evoluciones clínicas',
      children: [
        {
          kind: 'table',
          source: 'related.evolutions',
          repeatHeader: true,
          striped: true,
          compact: true,
          columns: [
            { header: 'Fecha', field: 'recordDate', width: '64pt', format: 'date' },
            {
              header: 'Nivel de logro',
              field: 'achievementLevel',
              width: '86pt',
              align: 'center',
              format: 'badge',
            },
            { header: 'Avance observado', field: 'progress', width: '*' },
            { header: 'Registrado por', field: 'authorName', width: '92pt' },
          ],
          when: 'related.evolutions.length',
        },
      ],
    },
    {
      kind: 'section',
      title: 'Acuerdos con familia',
      children: [
        {
          kind: 'table',
          source: 'related.family',
          repeatHeader: true,
          striped: true,
          compact: true,
          columns: [
            { header: 'Fecha', field: 'recordDate', width: '64pt', format: 'date' },
            { header: 'Participación', field: 'participationLevel', width: '82pt' },
            { header: 'Acuerdo para casa', field: 'homeAgreement', width: '*' },
            { header: 'Registrado por', field: 'authorName', width: '92pt' },
          ],
          when: 'related.family.length',
        },
      ],
    },
    {
      kind: 'section',
      title: 'Recomendaciones',
      children: [
        {
          kind: 'list',
          style: 'rx',
          source: 'related.recommendations',
          titleField: 'recommendationType',
          detailField: 'rationale',
          when: 'related.recommendations.length',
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
