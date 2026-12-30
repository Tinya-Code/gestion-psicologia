import { schema, string, number, date, json } from '@tinya-code/gas-admin';

export const packages = schema('packages', {
  fields: {
    id: string().primary().auto(),
    patientId: string().required(),
    therapistId: string().required(),
    packageNumber: number().required().min(1),
    label: string(),
    totalSessions: number().default(8).min(0),
    weeklyFrequency: number().default(2).min(1).max(6),
    startDate: date(),
    schedule: json(),
    status: string().default('Activo'),
    progress: string(),
    notes: string(),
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
      resource: 'sessions',
      foreignKey: 'packageId',
      action: 'restrict',
      where: { status: ['Asistió', 'Faltó'] },
      message: 'Este paquete tiene sesiones con asistencia registrada. Márcalo como Cancelado en lugar de eliminarlo.',
    },
    {
      resource: 'sessions',
      foreignKey: 'packageId',
      action: 'cascade',
    },
  ],
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['staff', 'admin', 'superadmin'],
    update: ['staff', 'admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
