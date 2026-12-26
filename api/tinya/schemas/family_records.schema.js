import { schema, string, date } from '@tinya-code/gas-admin';

export const family_records = schema('family_records', {
  fields: {
    id: string().primary().auto(),
    patientId: string().required(),
    therapistId: string().required(),
    recordDate: date().required(),
    participationLevel: string().required().default('Media'),
    homeAgreement: string().required(),
    authorName: string(),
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
    update: ['admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
