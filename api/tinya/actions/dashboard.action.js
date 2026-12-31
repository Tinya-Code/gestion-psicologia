import { action } from '@tinya-code/gas-admin';
import {
  computeAgeStage,
  computePackageProgress,
  formatPackageLabel,
} from '../lib/clinical-helpers.js';

export const dashboard = action('dashboard', {
  access: ['staff', 'admin', 'superadmin'],
  run({ user, db, storage }) {
    const isStaffOnly = user && user.role === 'staff' && user.is_super_admin !== true;
    const allPatients = (
      storage
        ? storage.find('patients', {}) || []
        : db.patients.list({ size: 200 }).rows || []
    ).filter((p) => p && p.deletedAt == null);
    const allSessions = (
      storage
        ? storage.find('sessions', {}) || []
        : db.sessions.list({ size: 200 }).rows || []
    ).filter((s) => s && s.deletedAt == null);
    const allPackages = (
      storage
        ? storage.find('packages', {}) || []
        : db.packages
          ? db.packages.list({ size: 200 }).rows || []
          : []
    ).filter((pkg) => pkg && pkg.deletedAt == null);
    const allUsers = isStaffOnly
      ? []
      : (
          storage
            ? storage.find('users', {}) || []
            : db.users
              ? db.users.list({ size: 200 }).rows || []
              : []
        ).filter((u) => u && u.deletedAt == null);

    const patientById = new Map(allPatients.map((p) => [String(p.id), p]));

    const visiblePatients = isStaffOnly
      ? allPatients.filter((p) => String(p.therapistId) === String(user.id))
      : allPatients;
    const visibleSessions = isStaffOnly
      ? allSessions.filter((s) => String(s.therapistId) === String(user.id))
      : allSessions;
    const visiblePackages = isStaffOnly
      ? allPackages.filter((pkg) => String(pkg.therapistId) === String(user.id))
      : allPackages;

    const attendedSessions = visibleSessions.filter((s) => s.status === 'Asistió').length;
    const pendingPlans = visibleSessions.filter(
      (s) => !String(s.topic ?? '').trim() || !String(s.activity ?? '').trim(),
    ).length;
    const feedbackSessions = visibleSessions.filter(
      (s) =>
        Boolean(s.feedback && String(s.feedback).trim()) ||
        Boolean(s.observation && String(s.observation).trim()),
    );
    const feedbackCount = feedbackSessions.length;

    const attendedByPackage = new Map();
    for (const s of visibleSessions) {
      if (s.status !== 'Asistió') continue;
      const pkgKey = String(s.packageId || '').trim();
      if (!pkgKey) continue;
      attendedByPackage.set(pkgKey, (attendedByPackage.get(pkgKey) || 0) + 1);
    }

    const packagesToRenew = visiblePackages
      .filter((pkg) => pkg.status === 'Activo' && Number(pkg.totalSessions) > 0)
      .map((pkg) => {
        const total = Number(pkg.totalSessions) || 0;
        const attended = attendedByPackage.get(String(pkg.id)) || 0;
        const remaining = Math.max(0, total - attended);
        const patient = patientById.get(String(pkg.patientId));
        return {
          id: pkg.patientId,
          packageId: pkg.id,
          patientName: patient?.fullName || 'Paciente',
          packageLabel: pkg.label || formatPackageLabel(pkg.packageNumber, total),
          progress: pkg.progress || computePackageProgress(attended, total),
          remaining,
          remainingLabel:
            remaining === 0
              ? 'Listo para renovar'
              : remaining === 1
                ? 'Queda 1 sesión'
                : `Quedan ${remaining} sesiones`,
        };
      })
      .filter((item) => item.remaining <= 2)
      .sort((a, b) => a.remaining - b.remaining);

    const activePackageByPatient = new Map();
    for (const pkg of visiblePackages) {
      const pid = String(pkg.patientId);
      const prev = activePackageByPatient.get(pid);
      if (!prev) {
        activePackageByPatient.set(pid, pkg);
        continue;
      }
      const pkgActive = pkg.status === 'Activo';
      const prevActive = prev.status === 'Activo';
      if (pkgActive && !prevActive) {
        activePackageByPatient.set(pid, pkg);
      } else if (pkgActive === prevActive && Number(pkg.packageNumber || 0) > Number(prev.packageNumber || 0)) {
        activePackageByPatient.set(pid, pkg);
      }
    }

    const therapists = isStaffOnly
      ? []
      : allUsers.filter((u) => u.role === 'staff' && u.active !== false);
    const staffSummary = isStaffOnly
      ? []
      : therapists.map((t) => {
          const assignedPatients = allPatients.filter((p) => String(p.therapistId) === String(t.id));
          const therapistSessions = allSessions.filter((s) => String(s.therapistId) === String(t.id));
          const pendingPlansCount = therapistSessions.filter(
            (s) => !String(s.topic ?? '').trim() || !String(s.activity ?? '').trim(),
          ).length;
          return {
            id: t.id,
            name: t.name,
            patientsCount: assignedPatients.length,
            sessionsCount: therapistSessions.length,
            pendingPlansCount,
            feedbackCount: therapistSessions.filter(
              (s) =>
                Boolean(s.feedback && String(s.feedback).trim()) ||
                Boolean(s.observation && String(s.observation).trim()),
            ).length,
          };
        });

    const recentPatients = visiblePatients
      .filter((p) => p.active !== false)
      .slice(0, 8)
      .map((p) => {
        const pkgRecord = activePackageByPatient.get(String(p.id));
        const total = pkgRecord ? Number(pkgRecord.totalSessions || 0) : Number(p.packageSessions || 0);
        const attended = pkgRecord
          ? attendedByPackage.get(String(pkgRecord.id)) || 0
          : visibleSessions.filter(
              (s) => String(s.patientId) === String(p.id) && s.status === 'Asistió',
            ).length;
        const progress =
          pkgRecord?.progress || p.packageProgress || computePackageProgress(attended, total);
        return {
          id: p.id,
          fullName: p.fullName,
          ageStage: p.ageStage || computeAgeStage(p.birthDate),
          therapyType: p.therapyType,
          packageSessions: total,
          packageProgress: progress,
          startDate: pkgRecord?.startDate || p.startDate || '—',
        };
      });

    const feedbackItems = feedbackSessions.slice(0, 8).map((s) => {
      const patient = patientById.get(String(s.patientId));
      const fb = String(s.feedback || '').trim();
      const obs = String(s.observation || '').trim();
      const combined = fb && obs ? `${fb} · Obs: ${obs}` : fb || obs;
      return {
        id: s.id,
        patientName: patient?.fullName || 'Paciente',
        sessionLabel: s.sessionTitle || `S${s.sessionNumber || '?'} · ${s.topic || 'Por planificar'}`,
        sessionDate: s.sessionDate || '',
        feedback: combined,
      };
    });

    const reminderText =
      pendingPlans > 0 || feedbackCount > 0
        ? `Tienes ${pendingPlans} ${pendingPlans === 1 ? 'sesión por planificar' : 'sesiones por planificar'} y ${feedbackCount} ${feedbackCount === 1 ? 'indicación de Dirección' : 'indicaciones de Dirección'} para revisar.`
        : 'Todas tus sesiones tienen tema y actividad completos. Buen trabajo.';

    return {
      totalTherapists: therapists.length,
      totalPatients: visiblePatients.length,
      attendedSessions,
      pendingPlans,
      feedbackCount,
      packagesToRenewCount: packagesToRenew.length,
      packagesToRenew: packagesToRenew.slice(0, 8).map(({ remaining: _r, ...item }) => item),
      recentPatients,
      staffSummary,
      feedbackItems,
      reminderText,
    };
  },
});
