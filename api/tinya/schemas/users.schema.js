import { schema, string, boolean, number } from '@tinya-code/gas-admin';

export const users = schema('users', {
  fields: {
    id: string().primary().auto(),
    email: string().required().unique(),
    name: string().required(),
    role: string().required().default('staff'),
    specialty: string(),
    phone: string(),
    active: boolean().default(true),
    is_super_admin: boolean().default(false),
    tokenVersion: number().default(1).secret(),
    lastLoginAt: number(),
  },
  scope: {
    bypassRoles: ['admin', 'superadmin', 'root'],
    byRole: {
      staff: [{ field: 'id', op: 'eq', value: '$user.id' }],
    },
  },
  options: { timestamps: true, softDelete: true, cache: true },
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['admin', 'superadmin'],
    update: ['admin', 'superadmin'],
    delete: ['superadmin'],
  },
});
