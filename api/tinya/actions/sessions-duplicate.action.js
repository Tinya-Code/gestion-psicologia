import { action, TinyaError } from '@tinya-code/gas-admin';
import {
  computePlanStatus,
  computeSessionTitle,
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

    const existingSessions = storage
      ? storage.find('sessions', {
          where: [{ field: 'patientId', op: 'eq', value: source.patientId }],
        }) || []
      : (db.sessions.list({ size: 200 }).rows || []).filter(
          (s) => String(s.patientId) === String(source.patientId),
        );
    const maxNumber = existingSessions.reduce(
      (max, s) => Math.max(max, Number(s.sessionNumber) || 0),
      0,
    );
    const nextNumber = maxNumber + 1;
    const nextDate = suggestNextDate(source.sessionDate, 2);

    const created = db.sessions.create({
      patientId: source.patientId,
      therapistId: source.therapistId,
      sessionNumber: nextNumber,
      sessionDate: nextDate,
      objective: source.objective || '',
      topic: source.topic || '',
      activity: source.activity || '',
      status: 'Pendiente',
      planStatus: computePlanStatus(source.topic, source.activity),
      patientGoal: source.patientGoal || '',
      therapyType: source.therapyType || '',
      sessionTitle: computeSessionTitle(nextNumber, source.topic),
      observation: '',
      feedback: '',
    }, { user });

    return created?.data ?? created;
  },
});
