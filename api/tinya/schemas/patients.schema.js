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
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['staff', 'admin', 'superadmin'],
    update: ['staff', 'admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
