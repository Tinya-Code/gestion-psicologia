import { schema, string, number, date } from '@tinya-code/gas-admin';

export const sessions = schema('sessions', {
  fields: {
    id: string().primary().auto(),
    patientId: string().required(),
    therapistId: string().required(),
    packageId: string(),
    packageLabel: string(),
    sessionNumber: number().required().min(1),
    sessionDate: date(),
    startTime: string(),
    endTime: string(),
    objective: string(),
    topic: string(),
    activity: string(),
    status: string().default('Pendiente'),
    planStatus: string().default('Por planificar'),
    patientGoal: string(),
    therapyType: string(),
    sessionTitle: string(),
    observation: string().access({
      read: ['admin', 'superadmin'],
      write: ['admin', 'superadmin'],
    }),
    feedback: string().access({
      read: ['staff', 'admin', 'superadmin'],
      write: ['admin', 'superadmin'],
    }),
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
  options: { timestamps: true, softDelete: true, cache: true },
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['staff', 'admin', 'superadmin'],
    update: ['staff', 'admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
