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
    bypassRoles: ['superadmin', 'root'],
    byRole: {
      staff: [{ field: 'id', op: 'eq', value: '$user.id' }],
      admin: [
        { field: 'role', op: 'in', value: ['staff', 'admin'] },
        { field: 'is_super_admin', op: 'neq', value: true },
      ],
    },
  },
  options: { timestamps: true, softDelete: true, cache: true },
  onDelete: [
    {
      resource: 'patients',
      foreignKey: 'therapistId',
      action: 'restrict',
      message: 'Esta licenciada tiene pacientes asignados. Reasigna sus pacientes antes de eliminarla.',
    },
    {
      resource: 'sessions',
      foreignKey: 'therapistId',
      action: 'restrict',
      where: { status: ['Pendiente', 'Reprogramada'] },
      message: 'Esta licenciada tiene sesiones pendientes o reprogramadas.',
    },
    {
      resource: 'system_push_tokens',
      foreignKey: 'userId',
      action: 'cascade',
    },
    {
      resource: 'system_notifications',
      foreignKey: 'recipientId',
      action: 'cascade',
    },
  ],
  access: {
    read: ['staff', 'admin', 'superadmin'],
    create: ['admin', 'superadmin'],
    update: ['admin', 'superadmin'],
    delete: ['admin', 'superadmin'],
  },
});
