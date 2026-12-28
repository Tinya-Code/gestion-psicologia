import { TinyaError } from '@tinya-code/gas-admin';
import { actorDisplayName } from './audit-helper.js';
import {
  computePackageProgress,
  computeSessionTitle,
  formatPackageLabel,
  formatPackageShortLabel,
  generatePlanDates,
  isSessionUnresolved,
  syncPackageAndPatientProgress,
  todayUtcIso,
} from './clinical-helpers.js';

export function withLock(runtime, fn, timeoutMs = 15000) {
  if (typeof runtime?.lock === 'function') {
    return runtime.lock(fn, timeoutMs);
  }
  return fn();
}

export function isNotDeleted(row) {
  return Boolean(row && row.deletedAt == null);
}

export function findPatientPackages(storage, patientId) {
  const rows =
    storage.find('packages', {
      where: [{ field: 'patientId', op: 'eq', value: patientId }],
    }) || [];
  return rows.filter(isNotDeleted);
}

export function findPatientSessions(storage, patientId) {
  const rows =
    storage.find('sessions', {
      where: [{ field: 'patientId', op: 'eq', value: patientId }],
    }) || [];
  return rows.filter(isNotDeleted);
}

/**
 * Option 3 business rule: block renewal/activation while any `'Activo'` package
 * for the patient still has `'Pendiente'` or `'Reprogramada'` sessions.
 * Returns the list of `'Activo'` packages (with 0 unresolved sessions) that should
 * be transitioned to `'Completado'`.
 */
export function assertNoUnresolvedActivePackage(storage, patientId) {
  const packages = findPatientPackages(storage, patientId);
  const activePackages = packages.filter((p) => p.status === 'Activo');
  if (activePackages.length === 0) return [];

  const sessions = findPatientSessions(storage, patientId);
  for (const pkg of activePackages) {
    let pkgSessions = sessions.filter((s) => String(s.packageId || '') === String(pkg.id));
    if (pkgSessions.length === 0) {
      // Backwards compatibility for legacy unlinked sessions before backfill runs.
      const legacySessions = sessions.filter((s) => !String(s.packageId || '').trim());
      if (legacySessions.length > 0 && activePackages.length === 1) {
        pkgSessions = legacySessions;
      }
    }
    const unresolvedCount = pkgSessions.filter(isSessionUnresolved).length;
    if (unresolvedCount > 0) {
      const label = pkg.label || formatPackageShortLabel(pkg.packageNumber);
      const word =
        unresolvedCount === 1
          ? 'sesión pendiente o reprogramada'
          : 'sesiones pendientes o reprogramadas';
      throw new TinyaError(
        'CONFLICT',
        `No se puede renovar mientras el paquete activo (${label}) tenga ${unresolvedCount} ${word}. Márcalas como Asistió o Faltó, o cancela el paquete actual antes de renovar.`,
      );
    }
  }
  return activePackages;
}

export function computeNextPackageNumber(storage, patientId) {
  const packages = findPatientPackages(storage, patientId);
  return packages.reduce((max, p) => Math.max(max, Number(p.packageNumber) || 0), 0) + 1;
}

export function buildSessionRowsForPackage({ runtime, now, patient, pkg }) {
  const total = Math.max(0, Math.floor(Number(pkg.totalSessions) || 0));
  if (total === 0) return [];
  const dates = generatePlanDates(pkg.startDate, total, pkg.weeklyFrequency);
  const shortLabel = formatPackageShortLabel(pkg.packageNumber);
  return dates.map((sessionDate, idx) => {
    const sessionNumber = idx + 1;
    const id =
      typeof runtime?.uuid === 'function'
        ? runtime.uuid()
        : `ses_${now}_${pkg.packageNumber}_${sessionNumber}`;
    return {
      id,
      patientId: patient.id,
      therapistId: pkg.therapistId,
      packageId: pkg.id,
      packageLabel: shortLabel,
      sessionNumber,
      sessionDate,
      objective: '',
      topic: '',
      activity: '',
      status: 'Pendiente',
      planStatus: 'Por planificar',
      patientGoal: patient.generalGoal || '',
      therapyType: patient.therapyType || '',
      sessionTitle: computeSessionTitle(sessionNumber, '', pkg.packageNumber),
      observation: '',
      feedback: '',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  });
}

function appendAuditEntryDirect({ storage, runtime, user, now, patientId, therapistId, eventType, description }) {
  if (!storage || !patientId || !therapistId) return;
  const id = typeof runtime?.uuid === 'function' ? runtime.uuid() : `aud_${now}`;
  const eventDate = new Date(now).toISOString().slice(0, 10);
  storage.insertMany('audit_logs', [
    {
      id,
      patientId,
      therapistId,
      eventDate,
      actorName: actorDisplayName(user),
      eventType,
      description,
      createdAt: now,
      updatedAt: now,
    },
  ]);
}

/**
 * Creates a new active package for a patient, enforces Option 3 (blocks renewal
 * if the active package still has pending/rescheduled sessions), closes any
 * resolved active packages as `'Completado'`, generates its sessions, mirrors
 * active package fields onto `patients`, and appends an audit log — all inside
 * ONE `runtime.lock(...)`.
 */
export function createPackageAndSessions({
  storage,
  runtime,
  user,
  patient,
  totalSessions,
  weeklyFrequency,
  startDate,
  notes,
  auditEventType = 'Renovación de paquete',
  auditDescription,
}) {
  if (!storage || !patient) {
    throw new TinyaError('VALIDATION_FAILED', 'Falta el paciente para crear el paquete.');
  }

  return withLock(
    runtime,
    () => {
      const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
      const activeToClose = assertNoUnresolvedActivePackage(storage, patient.id);
      const nextNumber = computeNextPackageNumber(storage, patient.id);
      const total = Math.max(0, Math.floor(Number(totalSessions) || 0));
      const freq = Math.min(Math.max(Math.floor(Number(weeklyFrequency) || 2), 1), 6);
      const cleanStartDate = startDate && String(startDate).trim() ? String(startDate).trim() : todayUtcIso(now);
      const label = formatPackageLabel(nextNumber, total);
      const progress = computePackageProgress(0, total);
      const pkgId =
        typeof runtime?.uuid === 'function' ? runtime.uuid() : `pkg_${now}_${nextNumber}`;

      if (activeToClose.length > 0) {
        storage.updateMany(
          'packages',
          activeToClose.map((p) => ({
            ...p,
            id: p.id,
            status: 'Completado',
            updatedAt: now,
          })),
        );
      }

      const pkg = {
        id: pkgId,
        patientId: patient.id,
        therapistId: patient.therapistId,
        packageNumber: nextNumber,
        label,
        totalSessions: total,
        weeklyFrequency: freq,
        startDate: cleanStartDate,
        status: 'Activo',
        progress,
        notes: String(notes ?? '').trim(),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      storage.insertMany('packages', [pkg]);

      const sessionRows = buildSessionRowsForPackage({ runtime, now, patient, pkg });
      if (sessionRows.length > 0) {
        storage.insertMany('sessions', sessionRows);
      }

      const latestPatient = storage.get('patients', patient.id) || patient;
      storage.updateMany('patients', [
        {
          ...latestPatient,
          id: latestPatient.id,
          activePackageId: pkg.id,
          activePackageLabel: pkg.label,
          packageSessions: total,
          weeklyFrequency: freq,
          startDate: cleanStartDate,
          packageProgress: progress,
          updatedAt: now,
        },
      ]);

      appendAuditEntryDirect({
        storage,
        runtime,
        user,
        now,
        patientId: patient.id,
        therapistId: patient.therapistId,
        eventType: auditEventType,
        description:
          auditDescription ||
          `${label} iniciado (${cleanStartDate}, ${freq}x/sem.).`,
      });

      return { pkg, sessionsCreated: sessionRows.length };
    },
    15000,
  );
}

/**
 * Completes side effects when a package record was created directly via
 * `POST /admin/packages` (after `packagesHook.beforeCreate` already validated
 * and normalized fields). Runs in ONE lock.
 */
export function finalizeCreatedPackage({ storage, runtime, user, record }) {
  if (!storage || !record) return;
  withLock(
    runtime,
    () => {
      const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
      const patient = storage.get('patients', record.patientId);
      if (!patient || patient.deletedAt != null) return;

      const allPackages = findPatientPackages(storage, record.patientId);
      const otherActive = allPackages.filter(
        (p) => String(p.id) !== String(record.id) && p.status === 'Activo',
      );
      if (otherActive.length > 0) {
        storage.updateMany(
          'packages',
          otherActive.map((p) => ({
            ...p,
            id: p.id,
            status: 'Completado',
            updatedAt: now,
          })),
        );
      }

      const existingForPkg = findPatientSessions(storage, record.patientId).filter(
        (s) => String(s.packageId || '') === String(record.id),
      );
      if (existingForPkg.length === 0 && Number(record.totalSessions) > 0) {
        const rows = buildSessionRowsForPackage({ runtime, now, patient, pkg: record });
        if (rows.length > 0) {
          storage.insertMany('sessions', rows);
        }
      }

      storage.updateMany('patients', [
        {
          ...patient,
          id: patient.id,
          activePackageId: record.id,
          activePackageLabel: record.label,
          packageSessions: Number(record.totalSessions) || 0,
          weeklyFrequency: Number(record.weeklyFrequency) || 2,
          startDate: record.startDate || patient.startDate || '',
          packageProgress: record.progress || computePackageProgress(0, record.totalSessions),
          updatedAt: now,
        },
      ]);

      appendAuditEntryDirect({
        storage,
        runtime,
        user,
        now,
        patientId: patient.id,
        therapistId: patient.therapistId,
        eventType: Number(record.packageNumber) === 1 ? 'Paquete inicial' : 'Renovación de paquete',
        description: `${record.label || formatPackageShortLabel(record.packageNumber)} iniciado (${record.startDate || 'sin fecha'}).`,
      });
    },
    15000,
  );
}

export { syncPackageAndPatientProgress };
