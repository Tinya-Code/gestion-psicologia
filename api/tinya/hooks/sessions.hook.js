import { hook } from '@tinya-code/gas-admin';
import { appendAuditLog, snippet } from '../lib/audit-helper.js';
import {
  computePlanStatus,
  computeSessionTitle,
  syncPatientProgress,
} from '../lib/clinical-helpers.js';

export const sessionsHook = hook('sessions', {
  beforeCreate({ data, storage }) {
    if (!data) return;
    data.planStatus = computePlanStatus(data.topic, data.activity);
    data.sessionTitle = computeSessionTitle(data.sessionNumber, data.topic);
    if (storage && data.patientId) {
      try {
        const patient = storage.get('patients', data.patientId);
        if (patient) {
          if (!data.patientGoal) data.patientGoal = patient.generalGoal || '';
          if (!data.therapyType) data.therapyType = patient.therapyType || '';
        }
      } catch {
        // Safe fallback if patient lookup fails.
      }
    }
  },
  beforeUpdate({ data, record, storage }) {
    if (!data || !record) return;
    const mergedTopic = data.topic !== undefined ? data.topic : record.topic;
    const mergedActivity = data.activity !== undefined ? data.activity : record.activity;
    const mergedNumber =
      data.sessionNumber !== undefined ? data.sessionNumber : record.sessionNumber;
    data.planStatus = computePlanStatus(mergedTopic, mergedActivity);
    data.sessionTitle = computeSessionTitle(mergedNumber, mergedTopic);
    if (storage && record.patientId && !record.patientGoal && !data.patientGoal) {
      try {
        const patient = storage.get('patients', record.patientId);
        if (patient) {
          data.patientGoal = patient.generalGoal || '';
          data.therapyType = patient.therapyType || '';
        }
      } catch {
        // Safe fallback.
      }
    }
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
      description: `Sesión N° ${record.sessionNumber}: ${record.topic || 'Por planificar'} (${record.status || 'Pendiente'}).`,
    });
    if (record.status === 'Asistió') {
      syncPatientProgress(storage, record.patientId, runtime);
    }
  },
  afterUpdate({ record, previous, storage, runtime, user }) {
    if (!record) return;
    const statusChanged = Boolean(previous && previous.status !== record.status);
    if (statusChanged) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.patientId,
        therapistId: record.therapistId,
        eventType: 'Asistencia actualizada',
        description: `Sesión N° ${record.sessionNumber}: ${previous.status || 'Pendiente'} → ${record.status}.`,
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
    if (statusChanged) {
      syncPatientProgress(storage, record.patientId, runtime);
    }
  },
  afterDelete({ record, storage, runtime }) {
    if (record?.patientId && record.status === 'Asistió') {
      syncPatientProgress(storage, record.patientId, runtime);
    }
  },
});
