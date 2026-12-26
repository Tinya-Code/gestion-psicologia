import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

export const usersSchema: ResourceSchema = {
  id: 'users',
  label: 'Licenciada',
  labelPlural: 'Licenciadas',
  description: 'Gestiona las cuentas autorizadas de Google, especialidades y roles de acceso.',
  kind: 'collection',
  navGroup: 'Equipo',
  navOrder: 30,
  access: { roles: ['admin', 'superadmin'] },
  uiViews: {
    list: { type: 'list' },
    create: { type: 'form', path: 'new' },
    edit: { type: 'form', path: ':key/edit' },
  },
  endpoint: {
    list: '/admin/users',
    get: '/admin/users/{key}',
    create: '/admin/users',
    update: '/admin/users/{key}',
    remove: '/admin/users/{key}',
  },
  keyField: 'id',
  titleField: 'name',
  search: ['name', 'email', 'specialty'],
  filters: [
    {
      key: 'role',
      label: 'Rol',
      type: 'select',
      options: [
        { value: 'staff', label: 'Licenciada' },
        { value: 'admin', label: 'Directora Clínica' },
        { value: 'superadmin', label: 'Super Admin', roles: ['superadmin'] },
      ],
    },
    { key: 'active', label: 'Activo', type: 'boolean' },
  ],
  listColumns: [
    { key: 'name', label: 'Nombre', sortable: true },
    { key: 'email', label: 'Correo electrónico', sortable: true },
    { key: 'specialty', label: 'Especialidad', sortable: true },
    { key: 'role', label: 'Rol', format: 'badge', sortable: true },
    { key: 'active', label: 'Activo', format: 'boolean', sortable: true },
  ],
  actions: [
    {
      id: 'viewPatients',
      type: 'navigate',
      label: 'Ver pacientes',
      surface: 'row',
      urlTemplate: '/patients?f_therapistId={id}',
    },
  ],
  fields: [
    { key: 'id', type: 'readonly-text', label: 'Código', hiddenOn: 'create', readonlyOn: 'always', width: 6 },
    { key: 'name', type: 'text', label: 'Nombre completo', required: true, width: 6 },
    {
      key: 'email',
      type: 'email',
      label: 'Correo electrónico',
      description: 'Debe coincidir con la cuenta de Google autorizada para iniciar sesión.',
      required: true,
      width: 6,
    },
    { key: 'specialty', type: 'text', label: 'Especialidad', width: 6 },
    { key: 'phone', type: 'phone', label: 'Teléfono', width: 6 },
    {
      key: 'role',
      type: 'dropdown',
      label: 'Rol',
      required: true,
      default: 'staff',
      width: 6,
      options: [
        { value: 'staff', label: 'Licenciada' },
        { value: 'admin', label: 'Directora Clínica' },
        { value: 'superadmin', label: 'Super Admin', roles: ['superadmin'] },
      ],
    },
    { key: 'active', type: 'boolean', label: 'Cuenta activa', default: true, width: 6 },
  ],
};
