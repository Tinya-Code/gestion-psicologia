import { hook } from '@tinya-code/gas-admin';

function assertCanManageSuperAdmin(data, record, user) {
  const actorRole = user?.role;
  if (actorRole === 'superadmin' || actorRole === 'root') {
    return;
  }
  const touchesSuperAdmin =
    data?.role === 'superadmin' ||
    data?.is_super_admin === true ||
    record?.role === 'superadmin' ||
    record?.is_super_admin === true;

  if (touchesSuperAdmin) {
    throw new Error('Solo un Super Admin puede asignar o modificar cuentas de Super Admin.');
  }
}

export const usersHook = hook('users', {
  beforeCreate({ data, user }) {
    assertCanManageSuperAdmin(data, null, user);
  },
  beforeUpdate({ data, record, user }) {
    assertCanManageSuperAdmin(data, record, user);
  },
});
