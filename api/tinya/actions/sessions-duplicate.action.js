import { action, TinyaError } from '@tinya-code/gas-admin';
import {
  computePlanStatus,
  computeSessionTitle,
  formatPackageShortLabel,
  suggestNextDate,
} from '../lib/clinical-helpers.js';

export const duplicateSession = action('sessions.duplicate', {
  access: ['staff', 'admin', 'superadmin'],
  run({ input, user, db, storage }) {
    const sourceId = input?.id;
    if (!sourceId) {
      throw new TinyaError('VALIDATION_FAILED', 'Falta el identificador de la sesión a duplicar.');
    }
    const source = db.sessions.get(sourceId);
    if (!source) {
      throw new TinyaError('NOT_FOUND', `Sesión no encontrada: ${sourceId}`);
    }
    const isStaffOnly = user && user.role === 'staff' && user.is_super_admin !== true;
    if (isStaffOnly && String(source.therapistId) !== String(user.id)) {
      throw new TinyaError('NOT_FOUND', `Sesión no encontrada: ${sourceId}`);
    }

    const sourcePackageId = String(source.packageId || '').trim();
    const allPatientSessions = storage
      ? (
          storage.find('sessions', {
            where: [{ field: 'patientId', op: 'eq', value: source.patientId }],
          }) || []
        ).filter((s) => s && s.deletedAt == null)
      : (db.sessions.list({ size: 200 }).rows || []).filter(
          (s) => String(s.patientId) === String(source.patientId),
        );

    const scopedSessions = sourcePackageId
      ? allPatientSessions.filter((s) => String(s.packageId || '') === sourcePackageId)
      : allPatientSessions;

    const maxNumber = scopedSessions.reduce(
      (max, s) => Math.max(max, Number(s.sessionNumber) || 0),
      0,
    );
    const nextNumber = maxNumber + 1;
    const nextDate = suggestNextDate(source.sessionDate, 2);

    let packageNumber = 0;
    let packageLabel = source.packageLabel || '';
    if (sourcePackageId && storage) {
      const pkg = storage.get('packages', sourcePackageId);
      if (pkg && pkg.deletedAt == null) {
        packageNumber = Number(pkg.packageNumber) || 0;
        packageLabel = formatPackageShortLabel(packageNumber);
      }
    }

    const created = db.sessions.create(
      {
        patientId: source.patientId,
        therapistId: source.therapistId,
        packageId: sourcePackageId,
        packageLabel,
        sessionNumber: nextNumber,
        sessionDate: nextDate,
        startTime: source.startTime || '',
        endTime: source.endTime || '',
        objective: source.objective || '',
        topic: source.topic || '',
        activity: source.activity || '',
        status: 'Pendiente',
        planStatus: computePlanStatus(source.topic, source.activity),
        patientGoal: source.patientGoal || '',
        therapyType: source.therapyType || '',
        sessionTitle: computeSessionTitle(nextNumber, source.topic, packageNumber),
        observation: '',
        feedback: '',
      },
      { user },
    );

    return created?.data ?? created;
  },
});
