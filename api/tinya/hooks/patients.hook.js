import { hook } from '@tinya-code/gas-admin';
import { appendAuditLog } from '../lib/audit-helper.js';
import {
  computeAgeStage,
  computePackageProgress,
  computeSessionTitle,
  generatePlanDates,
} from '../lib/clinical-helpers.js';

export const patientsHook = hook('patients', {
  beforeCreate({ data, runtime }) {
    if (!data) return;
    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    if (data.birthDate) {
      data.ageStage = computeAgeStage(data.birthDate, now);
    }
    data.packageProgress = computePackageProgress(0, Number(data.packageSessions || 0));
  },
  afterCreate({ record, emit, storage, runtime, user }) {
    if (typeof emit === 'function' && record) {
      emit('patient:registered', {
        patientId: record.id,
        therapistId: record.therapistId,
      });
    }
    if (!record) return;
    appendAuditLog({
      storage,
      runtime,
      user,
      patientId: record.id,
      therapistId: record.therapistId,
      eventType: 'Alta de paciente',
      description: `Paciente registrado: ${record.fullName} (${record.therapyType}).`,
    });

    const total = Math.max(0, Math.floor(Number(record.packageSessions) || 0));
    if (storage && total > 0) {
      try {
        const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
        const dates = generatePlanDates(record.startDate, total, record.weeklyFrequency);
        const rows = dates.map((sessionDate, idx) => {
          const sessionNumber = idx + 1;
          const id = typeof runtime?.uuid === 'function' ? runtime.uuid() : `ses_${now}_${sessionNumber}`;
          return {
            id,
            patientId: record.id,
            therapistId: record.therapistId,
            sessionNumber,
            sessionDate,
            objective: '',
            topic: '',
            activity: '',
            status: 'Pendiente',
            planStatus: 'Por planificar',
            patientGoal: record.generalGoal || '',
            therapyType: record.therapyType || '',
            sessionTitle: computeSessionTitle(sessionNumber, ''),
            observation: '',
            feedback: '',
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          };
        });
        if (typeof runtime?.lock === 'function') {
          runtime.lock(() => storage.insertMany('sessions', rows), 10000);
        } else {
          storage.insertMany('sessions', rows);
        }
      } catch (err) {
        runtime?.log?.('error', 'patients.afterCreate.sessions', {
          patientId: record.id,
          error: String(err),
        });
      }
    }
  },
  beforeUpdate({ data, record, storage, runtime }) {
    if (!data || !record) return;
    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    if (data.birthDate !== undefined) {
      data.ageStage = computeAgeStage(data.birthDate, now);
    }
    if (data.packageSessions !== undefined && storage) {
      const sessions =
        storage.find('sessions', {
          where: [{ field: 'patientId', op: 'eq', value: record.id }],
        }) || [];
      const attended = sessions.filter(
        (s) => s && s.deletedAt == null && s.status === 'Asistió',
      ).length;
      data.packageProgress = computePackageProgress(attended, data.packageSessions);
    }
  },
  afterUpdate({ record, previous, storage, runtime }) {
    if (!storage || !record || !previous) return;
    if (
      previous.generalGoal !== record.generalGoal ||
      previous.therapyType !== record.therapyType
    ) {
      try {
        const sessions =
          storage.find('sessions', {
            where: [{ field: 'patientId', op: 'eq', value: record.id }],
          }) || [];
        const updates = sessions
          .filter((s) => s && s.deletedAt == null)
          .map((s) => ({
            ...s,
            id: s.id,
            patientGoal: record.generalGoal || '',
            therapyType: record.therapyType || '',
          }));
        if (updates.length > 0) {
          if (typeof runtime?.lock === 'function') {
            runtime.lock(() => storage.updateMany('sessions', updates), 10000);
          } else {
            storage.updateMany('sessions', updates);
          }
        }
      } catch (err) {
        runtime?.log?.('error', 'patients.afterUpdate.sessions', {
          patientId: record.id,
          error: String(err),
        });
      }
    }
  },
});
