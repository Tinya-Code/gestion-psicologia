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
  onDelete: [
    {
      resource: 'system_notifications',
      foreignKey: 'recordId',
      action: 'cascade',
      where: { resource: 'sessions' },
    },
  ],
  notifications: [
    {
      id: 'session-feedback',
      on: 'afterUpdate',
      when: {
        field: 'feedback',
        changed: true,
        nonEmpty: true,
        actorRoles: ['admin', 'superadmin'],
      },
      recipientField: 'therapistId',
      excludeActor: true,
      type: 'session.feedback',
      title: 'Nueva indicación de Dirección',
      body: 'Dirección dejó una indicación en la Sesión N° {sessionNumber}.',
      pushTitle: 'Nueva indicación de Dirección',
      pushBody: 'Tienes una nueva indicación en una sesión. Ábrela en la app para ver el detalle.',
      link: '/sessions/{id}',
      channels: ['in_app', 'push'],
    },
  ],
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['staff', 'admin', 'superadmin'],
    update: ['staff', 'admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
