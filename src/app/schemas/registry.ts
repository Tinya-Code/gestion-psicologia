import {
  LucideCalendarDays,
  LucideClipboardList,
  LucideHistory,
  LucideHome,
  LucideLayoutDashboard,
  LucidePackage,
  LucideTrendingUp,
  LucideUserCog,
  LucideUsers,
} from '@lucide/angular';
import type { ResourceSchema } from '@tinya-code/gas-admin-ui';

import { auditLogsSchema } from './audit-logs.schema';
import { authSchema } from './auth.schema';
import { dashboardSchema } from './dashboard.schema';
import { evolutionsSchema } from './evolutions.schema';
import { familyRecordsSchema } from './family-records.schema';
import { packagesSchema } from './packages.schema';
import { patientsSchema } from './patients.schema';
import { RBAC_MANIFEST } from './rbac.manifest';
import { recommendationsSchema } from './recommendations.schema';
import { sessionsSchema } from './sessions.schema';
import { usersSchema } from './users.schema';

export { authSchema, RBAC_MANIFEST };

export const schemas: ResourceSchema[] = [
  { ...dashboardSchema, icon: LucideLayoutDashboard },
  { ...patientsSchema, icon: LucideUsers },
  { ...packagesSchema, icon: LucidePackage },
  { ...sessionsSchema, icon: LucideCalendarDays },
  { ...evolutionsSchema, icon: LucideTrendingUp },
  { ...familyRecordsSchema, icon: LucideHome },
  { ...recommendationsSchema, icon: LucideClipboardList },
  { ...auditLogsSchema, icon: LucideHistory },
  { ...usersSchema, icon: LucideUserCog },
];
