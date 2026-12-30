import { schema, string, number, boolean, date, json } from '@tinya-code/gas-admin';

export const patients = schema('patients', {
  fields: {
    id: string().primary().auto(),
    therapistId: string().required(),
    fullName: string().required(),
    birthDate: date().required(),
    therapyType: string().required(),
    diagnosis: string(),
    packageSessions: number().default(8).min(0),
    weeklyFrequency: number().default(2).min(1).max(6),
    startDate: date(),
    schedule: json(),
    generalGoal: string().required(),
    ageStage: string(),
    activePackageId: string(),
    activePackageLabel: string(),
    packageProgress: string(),
    active: boolean().default(true),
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
      foreignKey: 'patientId',
      action: 'restrict',
      where: { status: ['Asistió'] },
      message: 'Este paciente tiene sesiones con asistencia registrada. Desactívalo en lugar de eliminarlo para conservar el historial clínico.',
    },
    {
      resource: 'evolutions',
      foreignKey: 'patientId',
      action: 'restrict',
      message: 'Este paciente tiene registros de evolución clínica. Desactívalo en lugar de eliminarlo.',
    },
    {
      resource: 'packages',
      foreignKey: 'patientId',
      action: 'cascade',
    },
    {
      resource: 'sessions',
      foreignKey: 'patientId',
      action: 'cascade',
    },
    {
      resource: 'family_records',
      foreignKey: 'patientId',
      action: 'cascade',
    },
    {
      resource: 'recommendations',
      foreignKey: 'patientId',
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
