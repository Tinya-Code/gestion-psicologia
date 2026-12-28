import type { RbacManifest } from '@tinya-code/gas-admin-ui';

export const RBAC_MANIFEST: RbacManifest = {
  roles: ['staff', 'admin', 'superadmin'],
  unknownRolePolicy: 'exact',
  superAdminBypass: (user) => user.role === 'superadmin' || user['is_super_admin'] === true,
  effectiveRole: { claim: 'effective_role' },
  refresh: { mode: 'manual' },
  roleLabels: {
    staff: 'Licenciada',
    admin: 'Directora Clínica',
    superadmin: 'Super Admin',
  },
  privileges: {
    'dashboard.read': ['staff', 'admin', 'superadmin'],
    'dashboard.admin': ['admin', 'superadmin'],
    'dashboard.staff': ['staff'],

    'users.read': ['admin', 'superadmin'],
    'users.create': ['admin', 'superadmin'],
    'users.update': ['admin', 'superadmin'],
    'users.delete': ['admin', 'superadmin'],

    'patients.read': ['staff', 'admin', 'superadmin'],
    'patients.create': ['staff', 'admin', 'superadmin'],
    'patients.update': ['staff', 'admin', 'superadmin'],
    'patients.delete': ['admin', 'superadmin'],
    'patients.renew': ['staff', 'admin', 'superadmin'],

    'packages.read': ['staff', 'admin', 'superadmin'],
    'packages.create': ['staff', 'admin', 'superadmin'],
    'packages.update': ['staff', 'admin', 'superadmin'],
    'packages.delete': ['admin', 'superadmin'],

    'sessions.read': ['staff', 'admin', 'superadmin'],
    'sessions.create': ['staff', 'admin', 'superadmin'],
    'sessions.update': ['staff', 'admin', 'superadmin'],
    'sessions.delete': ['admin', 'superadmin'],
    'sessions.duplicate': ['staff', 'admin', 'superadmin'],
    'sessions.supervision': ['admin', 'superadmin'],

    'evolutions.read': ['staff', 'admin', 'superadmin'],
    'evolutions.create': ['staff', 'admin', 'superadmin'],
    'evolutions.update': ['admin', 'superadmin'],
    'evolutions.delete': ['admin', 'superadmin'],

    'family_records.read': ['staff', 'admin', 'superadmin'],
    'family_records.create': ['staff', 'admin', 'superadmin'],
    'family_records.update': ['admin', 'superadmin'],
    'family_records.delete': ['admin', 'superadmin'],

    'recommendations.read': ['staff', 'admin', 'superadmin'],
    'recommendations.create': ['staff', 'admin', 'superadmin'],
    'recommendations.update': ['admin', 'superadmin'],
    'recommendations.delete': ['admin', 'superadmin'],

    'audit_logs.read': ['staff', 'admin', 'superadmin'],
  },
};
