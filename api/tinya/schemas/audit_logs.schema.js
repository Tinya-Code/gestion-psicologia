import { schema, string, date } from '@tinya-code/gas-admin';

export const audit_logs = schema('audit_logs', {
  fields: {
    id: string().primary().auto(),
    patientId: string().required(),
    therapistId: string().required(),
    eventDate: date().required(),
    actorName: string(),
    eventType: string().required(),
    description: string().required(),
  },
  scope: {
    bypassRoles: ['admin', 'superadmin', 'root'],
    byRole: {
      staff: [{ field: 'therapistId', op: 'eq', value: '$user.id' }],
    },
    enforceOnWrite: {
      staff: { therapistId: '$user.id' },
    },
  },
  options: { timestamps: true, softDelete: false, cache: true },
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['admin', 'superadmin'],
    update: [],
    delete: [],
  },
});
