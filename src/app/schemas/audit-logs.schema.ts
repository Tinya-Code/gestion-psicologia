import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

export const auditLogsSchema: ResourceSchema = {
  id: 'audit_logs',
  label: 'Evento',
  labelPlural: 'Historial',
  kind: 'collection',
  hiddenInNav: true,
  navGroup: 'Atención Clínica',
  navOrder: 36,
  permissions: { create: false, update: false, remove: false },
  uiViews: {
    list: { type: 'list' },
    detail: { type: 'detail', path: ':key' },
  },
  endpoint: {
    list: '/admin/audit_logs',
    get: '/admin/audit_logs/{key}',
  },
  keyField: 'id',
  titleField: 'eventType',
  search: ['eventType', 'description', 'actorName'],
  listColumns: [
    { key: 'eventDate', label: 'Fecha', format: 'date', sortable: true },
    { key: 'eventType', label: 'Tipo', format: 'badge', sortable: true },
    { key: 'actorName', label: 'Usuario', sortable: true },
    { key: 'description', label: 'Detalle', sortable: false },
  ],
  detail: {
    enabled: true,
    allowEdit: false,
    allowDelete: false,
    headerFields: ['eventType', 'eventDate'],
  },
  fields: [
    { key: 'eventDate', type: 'date', label: 'Fecha', readonly: true, width: 4 },
    { key: 'actorName', type: 'text', label: 'Usuario', readonly: true, width: 4 },
    { key: 'eventType', type: 'text', label: 'Evento', readonly: true, width: 4 },
    { key: 'description', type: 'textarea', label: 'Descripción', readonly: true, width: 12 },
  ],
};
