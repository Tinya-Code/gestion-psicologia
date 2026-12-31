import { hook, TinyaError } from '@tinya-code/gas-admin';
import { appendAuditLog, snippet } from '../lib/audit-helper.js';
import {
  computeEndTime,
  computePlanStatus,
  computeSessionTitle,
  DEFAULT_SESSION_MINUTES,
  formatPackageShortLabel,
  syncPackageAndPatientProgress,
  timeToMinutes,
} from '../lib/clinical-helpers.js';

function assertValidTimeRange(startTime, endTime) {
  const startStr = String(startTime ?? '').trim();
  const endStr = String(endTime ?? '').trim();
  if (!startStr || !endStr) return;
  const startMins = timeToMinutes(startStr);
  const endMins = timeToMinutes(endStr);
  if (startMins !== null && endMins !== null && endMins <= startMins) {
    throw new TinyaError(
      'VALIDATION_FAILED',
      'La hora de fin debe ser posterior a la hora de inicio.',
      [{ field: 'endTime', message: 'Debe ser posterior a la hora de inicio.' }],
    );
  }
}

function logHookWarning(runtime, context, err) {
  runtime?.log?.('warn', 'sessions_hook_lookup_failed', {
    context,
    error: err && err.message ? err.message : String(err),
  });
}

function resolvePackage(storage, packageId, patient, runtime) {
  if (!storage) return null;
  const candidateId = packageId || patient?.activePackageId || '';
  if (!candidateId) return null;
  try {
    const pkg = storage.get('packages', candidateId);
    return pkg && pkg.deletedAt == null ? pkg : null;
  } catch (err) {
    logHookWarning(runtime, 'resolvePackage', err);
    return null;
  }
}

export const sessionsHook = hook('sessions', {
  beforeCreate({ data, storage, runtime }) {
    if (!data) return;
    data.planStatus = computePlanStatus(data.topic, data.activity);
    if (data.startTime && !String(data.endTime ?? '').trim()) {
      data.endTime = computeEndTime(data.startTime, DEFAULT_SESSION_MINUTES);
    }
    assertValidTimeRange(data.startTime, data.endTime);
    let pkgNumber = 0;
    if (storage && data.patientId) {
      try {
        const patient = storage.get('patients', data.patientId);
        if (patient) {
          if (!data.patientGoal) data.patientGoal = patient.generalGoal || '';
          if (!data.therapyType) data.therapyType = patient.therapyType || '';
        }
        const pkg = resolvePackage(storage, data.packageId, patient, runtime);
        if (pkg) {
          data.packageId = pkg.id;
          data.packageLabel = formatPackageShortLabel(pkg.packageNumber);
          pkgNumber = Number(pkg.packageNumber) || 0;
        }
      } catch (err) {
        logHookWarning(runtime, 'beforeCreate', err);
      }
    }
    data.sessionTitle = computeSessionTitle(data.sessionNumber, data.topic, pkgNumber);
  },
  beforeUpdate({ data, record, storage, runtime }) {
    if (!data || !record) return;
    const mergedTopic = data.topic !== undefined ? data.topic : record.topic;
    const mergedActivity = data.activity !== undefined ? data.activity : record.activity;
    const mergedNumber =
      data.sessionNumber !== undefined ? data.sessionNumber : record.sessionNumber;
    const mergedPackageId = data.packageId !== undefined ? data.packageId : record.packageId;
    const hasExplicitEnd =
      data.endTime !== undefined && String(data.endTime ?? '').trim() !== '';
    if (data.startTime !== undefined) {
      if (!data.startTime) {
        if (!hasExplicitEnd) data.endTime = '';
      } else if (!hasExplicitEnd) {
        data.endTime = computeEndTime(data.startTime, DEFAULT_SESSION_MINUTES);
      }
    }
    const mergedStart = data.startTime !== undefined ? data.startTime : record.startTime;
    const mergedEnd = data.endTime !== undefined ? data.endTime : record.endTime;
    assertValidTimeRange(mergedStart, mergedEnd);

    let pkgNumber = 0;
    if (storage && record.patientId) {
      try {
        const patient = storage.get('patients', record.patientId);
        if (patient && !record.patientGoal && !data.patientGoal) {
          data.patientGoal = patient.generalGoal || '';
          data.therapyType = patient.therapyType || '';
        }
        const pkg = resolvePackage(storage, mergedPackageId, null, runtime);
        if (pkg) {
          data.packageLabel = formatPackageShortLabel(pkg.packageNumber);
          pkgNumber = Number(pkg.packageNumber) || 0;
        }
      } catch (err) {
        logHookWarning(runtime, 'beforeUpdate', err);
      }
    }

    data.planStatus = computePlanStatus(mergedTopic, mergedActivity);
    data.sessionTitle = computeSessionTitle(mergedNumber, mergedTopic, pkgNumber);
  },
  afterCreate({ record, storage, runtime, user }) {
    if (!record) return;
    appendAuditLog({
      storage,
      runtime,
      user,
      patientId: record.patientId,
      therapistId: record.therapistId,
      eventType: 'Sesión planificada',
      description: `Sesión N° ${record.sessionNumber}${record.packageLabel ? ` (${record.packageLabel})` : ''}: ${record.topic || 'Por planificar'} (${record.status || 'Pendiente'}).`,
    });
    if (record.status === 'Asistió') {
      syncPackageAndPatientProgress(storage, record.patientId, record.packageId, runtime);
    }
  },
  afterUpdate({ record, previous, storage, runtime, user }) {
    if (!record) return;
    const statusChanged = Boolean(previous && previous.status !== record.status);
    const packageChanged = Boolean(
      previous && String(previous.packageId || '') !== String(record.packageId || ''),
    );
    if (statusChanged) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.patientId,
        therapistId: record.therapistId,
        eventType: 'Asistencia actualizada',
        description: `Sesión N° ${record.sessionNumber}${record.packageLabel ? ` (${record.packageLabel})` : ''}: ${previous.status || 'Pendiente'} → ${record.status}.`,
      });
    }
    if (record.feedback && (!previous || previous.feedback !== record.feedback)) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.patientId,
        therapistId: record.therapistId,
        eventType: 'Indicación de Dirección',
        description: `Nueva indicación en sesión N° ${record.sessionNumber}: ${snippet(record.feedback)}`,
      });
    }
    if (record.observation && (!previous || previous.observation !== record.observation)) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.patientId,
        therapistId: record.therapistId,
        eventType: 'Observación de Dirección',
        description: `Nueva observación en sesión N° ${record.sessionNumber}: ${snippet(record.observation)}`,
      });
    }
    if (packageChanged && previous?.packageId) {
      syncPackageAndPatientProgress(storage, record.patientId, previous.packageId, runtime);
    }
    if (statusChanged || packageChanged) {
      syncPackageAndPatientProgress(storage, record.patientId, record.packageId, runtime);
    }
  },
  afterDelete({ record, storage, runtime }) {
    if (record?.patientId) {
      syncPackageAndPatientProgress(storage, record.patientId, record.packageId, runtime);
    }
  },
});
