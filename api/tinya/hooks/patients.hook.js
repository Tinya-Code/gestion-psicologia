import { hook } from '@tinya-code/gas-admin';
import { appendAuditLog } from '../lib/audit-helper.js';
import {
  computeAgeStage,
  computePackageProgress,
  formatPackageLabel,
} from '../lib/clinical-helpers.js';
import { createPackageAndSessions, withLock } from '../lib/packages-helper.js';

export const patientsHook = hook('patients', {
  beforeCreate({ data, runtime }) {
    if (!data) return;
    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    if (data.birthDate) {
      data.ageStage = computeAgeStage(data.birthDate, now);
    }
    const total = Math.max(0, Math.floor(Number(data.packageSessions) || 0));
    data.packageSessions = total;
    data.weeklyFrequency = Math.min(Math.max(Math.floor(Number(data.weeklyFrequency) || 2), 1), 6);
    data.packageProgress = computePackageProgress(0, total);
    data.activePackageLabel = formatPackageLabel(1, total);
  },
  afterCreate({ record, emit, storage, runtime, user }) {
    if (typeof emit === 'function' && record) {
      emit('patient:registered', {
        patientId: record.id,
        therapistId: record.therapistId,
      });
    }
    if (!record) return;
    if (!storage) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.id,
        therapistId: record.therapistId,
        eventType: 'Alta de paciente',
        description: `Paciente registrado: ${record.fullName} (${record.therapyType}).`,
      });
      return;
    }

    const total = Math.max(0, Math.floor(Number(record.packageSessions) || 0));
    const freq = Math.min(Math.max(Math.floor(Number(record.weeklyFrequency) || 2), 1), 6);
    createPackageAndSessions({
      storage,
      runtime,
      user,
      patient: record,
      totalSessions: total,
      weeklyFrequency: freq,
      startDate: record.startDate,
      schedule: record.schedule,
      notes: '',
      auditEventType: 'Alta de paciente',
      auditDescription: `Paciente registrado: ${record.fullName} (${record.therapyType}) con ${formatPackageLabel(1, total)}.`,
    });
  },
  beforeUpdate({ data, record, runtime }) {
    if (!data || !record) return;
    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    if (data.birthDate !== undefined) {
      data.ageStage = computeAgeStage(data.birthDate, now);
    }
    // Single source of truth: plan fields are owned by `packages` and mirrored read-only.
    delete data.packageSessions;
    delete data.weeklyFrequency;
    delete data.startDate;
    delete data.schedule;
    delete data.activePackageId;
    delete data.activePackageLabel;
    delete data.packageProgress;
  },
  afterUpdate({ record, previous, storage, runtime }) {
    if (!storage || !record || !previous) return;
    if (
      previous.generalGoal !== record.generalGoal ||
      previous.therapyType !== record.therapyType
    ) {
      try {
        withLock(
          runtime,
          () => {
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
              storage.updateMany('sessions', updates);
            }
          },
          10000,
        );
      } catch (err) {
        runtime?.log?.('error', 'patients.afterUpdate.sessions', {
          patientId: record.id,
          error: String(err),
        });
      }
    }
  },
});
