import { action } from '@tinya-code/gas-admin';
import { computeAgeStage, computePackageProgress } from '../lib/clinical-helpers.js';

export const dashboard = action('dashboard', {
  access: ['staff', 'admin', 'superadmin'],
  run({ user, db, storage }) {
    const isStaffOnly = user && user.role === 'staff' && user.is_super_admin !== true;
    const allPatients = storage
      ? storage.find('patients', {}) || []
      : db.patients.list({ size: 200 }).rows || [];
    const allSessions = storage
      ? storage.find('sessions', {}) || []
      : db.sessions.list({ size: 200 }).rows || [];
    const allUsers = isStaffOnly
      ? []
      : storage
        ? storage.find('users', {}) || []
        : db.users
          ? db.users.list({ size: 200 }).rows || []
          : [];

    const patientById = new Map(allPatients.map((p) => [String(p.id), p]));

    const visiblePatients = isStaffOnly
      ? allPatients.filter((p) => String(p.therapistId) === String(user.id))
      : allPatients;
    const visibleSessions = isStaffOnly
      ? allSessions.filter((s) => String(s.therapistId) === String(user.id))
      : allSessions;

    const attendedSessions = visibleSessions.filter((s) => s.status === 'Asistió').length;
    const pendingPlans = visibleSessions.filter(
      (s) => !String(s.topic ?? '').trim() || !String(s.activity ?? '').trim(),
    ).length;
    const feedbackSessions = visibleSessions.filter((s) =>
      Boolean(s.feedback && String(s.feedback).trim()),
    );
    const feedbackCount = feedbackSessions.length;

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
            feedbackCount: therapistSessions.filter((s) =>
              Boolean(s.feedback && String(s.feedback).trim()),
            ).length,
          };
        });

    const recentPatients = visiblePatients
      .filter((p) => p.active !== false)
      .slice(0, 8)
      .map((p) => {
        const attended = visibleSessions.filter(
          (s) => String(s.patientId) === String(p.id) && s.status === 'Asistió',
        ).length;
        const pkg = Number(p.packageSessions || 0);
        return {
          id: p.id,
          fullName: p.fullName,
          ageStage: p.ageStage || computeAgeStage(p.birthDate),
          therapyType: p.therapyType,
          packageSessions: pkg,
          packageProgress: p.packageProgress || computePackageProgress(attended, pkg),
          startDate: p.startDate || '—',
        };
      });

    const feedbackItems = feedbackSessions.slice(0, 8).map((s) => {
      const patient = patientById.get(String(s.patientId));
      return {
        id: s.id,
        patientName: patient?.fullName || 'Paciente',
        sessionLabel: s.sessionTitle || `S${s.sessionNumber || '?'} · ${s.topic || 'Por planificar'}`,
        sessionDate: s.sessionDate || '',
        feedback: String(s.feedback || '').trim(),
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
      recentPatients,
      staffSummary,
      feedbackItems,
      reminderText,
    };
  },
});
