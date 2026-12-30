import { hook, TinyaError } from '@tinya-code/gas-admin';
import { appendAuditLog } from '../lib/audit-helper.js';
import {
  computePackageProgress,
  formatPackageLabel,
  syncPackageAndPatientProgress,
} from '../lib/clinical-helpers.js';
import {
  assertNoUnresolvedActivePackage,
  computeNextPackageNumber,
  finalizeCreatedPackage,
  findPatientPackages,
} from '../lib/packages-helper.js';

export const packagesHook = hook('packages', {
  beforeCreate({ data, storage, user }) {
    if (!data) return;
    if (!data.patientId) {
      throw new TinyaError('VALIDATION_FAILED', 'Falta seleccionar el paciente del paquete.');
    }
    if (!storage) return;

    const patient = storage.get('patients', data.patientId);
    if (!patient || patient.deletedAt != null) {
      throw new TinyaError('NOT_FOUND', `Paciente no encontrado: ${data.patientId}`);
    }
    const isStaffOnly = user && user.role === 'staff' && user.is_super_admin !== true;
    if (isStaffOnly && String(patient.therapistId) !== String(user.id)) {
      throw new TinyaError('NOT_FOUND', `Paciente no encontrado: ${data.patientId}`);
    }

    assertNoUnresolvedActivePackage(storage, data.patientId);

    const nextNumber = computeNextPackageNumber(storage, data.patientId);
    const total = Math.max(0, Math.floor(Number(data.totalSessions) || 0));
    const freq = Math.min(Math.max(Math.floor(Number(data.weeklyFrequency) || 2), 1), 6);

    data.therapistId = patient.therapistId;
    data.packageNumber = nextNumber;
    data.totalSessions = total;
    data.weeklyFrequency = freq;
    data.status = 'Activo';
    data.label = formatPackageLabel(nextNumber, total);
    data.progress = computePackageProgress(0, total);
  },
  afterCreate({ record, storage, runtime, user }) {
    if (!record || !storage) return;
    finalizeCreatedPackage({ storage, runtime, user, record });
  },
  beforeUpdate({ data, record, storage }) {
    if (!data || !record) return;
    // Keep structural package fields immutable so generated sessions stay consistent.
    delete data.patientId;
    delete data.therapistId;
    delete data.packageNumber;
    delete data.totalSessions;
    delete data.weeklyFrequency;
    delete data.startDate;
    delete data.schedule;
    delete data.label;
    delete data.progress;

    if (data.status === 'Activo' && record.status !== 'Activo' && storage) {
      const others = findPatientPackages(storage, record.patientId).filter(
        (p) => String(p.id) !== String(record.id) && p.status === 'Activo',
      );
      if (others.length > 0) {
        throw new TinyaError(
          'CONFLICT',
          'Ya existe otro paquete Activo para este paciente. Finaliza o cancela ese paquete antes de reactivar este.',
        );
      }
    }
  },
  afterUpdate({ record, previous, storage, runtime, user }) {
    if (!record || !storage) return;
    if (previous && previous.status !== record.status) {
      appendAuditLog({
        storage,
        runtime,
        user,
        patientId: record.patientId,
        therapistId: record.therapistId,
        eventType: 'Estado de paquete actualizado',
        description: `${record.label || `Paquete #${record.packageNumber}`}: ${previous.status} → ${record.status}.`,
      });
      syncPackageAndPatientProgress(storage, record.patientId, record.id, runtime);
    }
  },
  afterDelete({ record, storage, runtime }) {
    if (record?.patientId) {
      syncPackageAndPatientProgress(storage, record.patientId, null, runtime);
    }
  },
});
