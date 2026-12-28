import { action } from '@tinya-code/gas-admin';
import {
  computePackageProgress,
  computeSessionTitle,
  formatPackageLabel,
  formatPackageShortLabel,
  isSessionUnresolved,
  todayUtcIso,
} from '../lib/clinical-helpers.js';
import { isNotDeleted, withLock } from '../lib/packages-helper.js';

/**
 * One-shot idempotent backfill that creates `Paquete #1` for every existing
 * patient without package rows and links their legacy sessions (`packageId === ''`).
 */
export const backfillPackages = action('packages.backfill', {
  access: ['root', 'superadmin'],
  run({ storage, runtime }) {
    return withLock(
      runtime,
      () => {
        const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
        const patients = (storage.find('patients', {}) || []).filter(isNotDeleted);
        const existingPackages = (storage.find('packages', {}) || []).filter(isNotDeleted);
        const sessions = (storage.find('sessions', {}) || []).filter(isNotDeleted);

        const hasPackage = new Set(existingPackages.map((p) => String(p.patientId)));

        let packagesCreated = 0;
        let sessionsLinked = 0;
        let patientsUpdated = 0;
        let skipped = 0;

        const packagesToInsert = [];
        const sessionsToUpdate = [];
        const patientsToUpdate = [];

        for (const patient of patients) {
          const patientId = String(patient.id);
          if (hasPackage.has(patientId)) {
            skipped += 1;
            continue;
          }

          const total = Math.max(0, Math.floor(Number(patient.packageSessions) || 0));
          const freq = Math.min(Math.max(Math.floor(Number(patient.weeklyFrequency) || 2), 1), 6);
          const startDate = patient.startDate || todayUtcIso(now);
          const legacySessions = sessions.filter(
            (s) => String(s.patientId) === patientId && !String(s.packageId || '').trim(),
          );
          const attended = legacySessions.filter((s) => s.status === 'Asistió').length;
          const unresolved = legacySessions.filter(isSessionUnresolved).length;
          const status =
            total > 0 && attended >= total && unresolved === 0 ? 'Completado' : 'Activo';
          const label = formatPackageLabel(1, total);
          const shortLabel = formatPackageShortLabel(1);
          const progress = computePackageProgress(attended, total);
          const pkgId =
            typeof runtime?.uuid === 'function' ? runtime.uuid() : `pkg_bf_${patientId}`;

          packagesToInsert.push({
            id: pkgId,
            patientId: patient.id,
            therapistId: patient.therapistId,
            packageNumber: 1,
            label,
            totalSessions: total,
            weeklyFrequency: freq,
            startDate,
            status,
            progress,
            notes: 'Paquete inicial migrado automáticamente.',
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          });
          packagesCreated += 1;

          for (const s of legacySessions) {
            sessionsToUpdate.push({
              ...s,
              id: s.id,
              packageId: pkgId,
              packageLabel: shortLabel,
              sessionTitle: computeSessionTitle(s.sessionNumber, s.topic, 1),
              updatedAt: now,
            });
            sessionsLinked += 1;
          }

          patientsToUpdate.push({
            ...patient,
            id: patient.id,
            activePackageId: pkgId,
            activePackageLabel: label,
            packageSessions: total,
            weeklyFrequency: freq,
            startDate,
            packageProgress: progress,
            updatedAt: now,
          });
          patientsUpdated += 1;
        }

        if (packagesToInsert.length > 0) {
          storage.insertMany('packages', packagesToInsert);
        }
        if (sessionsToUpdate.length > 0) {
          storage.updateMany('sessions', sessionsToUpdate);
        }
        if (patientsToUpdate.length > 0) {
          storage.updateMany('patients', patientsToUpdate);
        }

        return {
          packagesCreated,
          sessionsLinked,
          patientsUpdated,
          skipped,
        };
      },
      20000,
    );
  },
});
