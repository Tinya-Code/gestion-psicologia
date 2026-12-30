import { action, TinyaError } from '@tinya-code/gas-admin';
import { todayUtcIso } from '../lib/clinical-helpers.js';
import { createPackageAndSessions } from '../lib/packages-helper.js';

export const renewPatientPackage = action('patients.renew', {
  access: ['staff', 'admin', 'superadmin'],
  run({ input, user, storage, runtime }) {
    const patientId = input?.id;
    if (!patientId) {
      throw new TinyaError('VALIDATION_FAILED', 'Falta el identificador del paciente.');
    }
    const patient = storage.get('patients', patientId);
    if (!patient || patient.deletedAt != null) {
      throw new TinyaError('NOT_FOUND', `Paciente no encontrado: ${patientId}`);
    }
    const isStaffOnly = user && user.role === 'staff' && user.is_super_admin !== true;
    if (isStaffOnly && String(patient.therapistId) !== String(user.id)) {
      throw new TinyaError('NOT_FOUND', `Paciente no encontrado: ${patientId}`);
    }

    const totalSessions = Number(input?.totalSessions);
    if (!Number.isFinite(totalSessions) || totalSessions < 0) {
      throw new TinyaError('VALIDATION_FAILED', 'La cantidad de sesiones debe ser 0 o mayor.');
    }

    const rawFreq =
      input?.weeklyFrequency !== undefined && input?.weeklyFrequency !== ''
        ? input.weeklyFrequency
        : patient.weeklyFrequency ?? 2;
    const weeklyFrequency = Number(rawFreq);
    if (!Number.isFinite(weeklyFrequency) || weeklyFrequency < 1 || weeklyFrequency > 6) {
      throw new TinyaError(
        'VALIDATION_FAILED',
        'La frecuencia semanal debe estar entre 1 y 6 sesiones por semana.',
      );
    }

    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    const rawStartDate = String(input?.startDate ?? '').trim();
    const startDate = rawStartDate || todayUtcIso(now);
    if (!/^\d{4}-\d{2}-\d{2}/.test(startDate)) {
      throw new TinyaError('VALIDATION_FAILED', 'La fecha de inicio no es válida (usa YYYY-MM-DD).');
    }

    const notes = String(input?.notes ?? '').trim();
    const { pkg, sessionsCreated } = createPackageAndSessions({
      storage,
      runtime,
      user,
      patient,
      totalSessions: Math.floor(totalSessions),
      weeklyFrequency: Math.floor(weeklyFrequency),
      startDate: startDate.slice(0, 10),
      schedule: input?.schedule,
      notes,
      auditEventType: 'Renovación de paquete',
    });

    return {
      id: pkg.id,
      package: pkg,
      sessionsCreated,
    };
  },
});
