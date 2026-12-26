import { hook } from '@tinya-code/gas-admin';

function assertCanManageSuperAdmin(data, record, user, reject) {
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
    reject('FORBIDDEN', 'Solo un Super Admin puede asignar o modificar cuentas de Super Admin.');
  }
}

export const usersHook = hook('users', {
  beforeCreate({ data, user, reject }) {
    assertCanManageSuperAdmin(data, null, user, reject);
  },
  beforeUpdate({ data, record, user, reject }) {
    assertCanManageSuperAdmin(data, record, user, reject);
  },
  beforeDelete({ id, user, storage, reject }) {
    if (user?.id && String(id) === String(user.id)) {
      reject('FORBIDDEN', 'No puedes eliminar tu propia cuenta.');
    }
    const target = storage && typeof storage.get === 'function' ? storage.get('users', id) : null;
    assertCanManageSuperAdmin(null, target, user, reject);
  },
});
