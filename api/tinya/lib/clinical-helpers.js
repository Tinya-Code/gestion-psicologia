export const DEFAULT_SESSION_MINUTES = 45;

export function timeToMinutes(hhmm) {
  const match = /^(\d{2}):(\d{2})/.exec(String(hhmm ?? '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function computeEndTime(startTime, durationMinutes = DEFAULT_SESSION_MINUTES) {
  const startMins = timeToMinutes(startTime);
  if (startMins === null) return '';
  const total = startMins + durationMinutes;
  const endH = String(Math.floor((total % 1440) / 60)).padStart(2, '0');
  const endM = String(total % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

export function computeAgeStage(birthDate, nowMs = Date.now()) {
  if (!birthDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(birthDate).trim());
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const now = new Date(nowMs);
  let age = now.getUTCFullYear() - year;
  const curMonth = now.getUTCMonth() + 1;
  const curDay = now.getUTCDate();
  if (curMonth < month || (curMonth === month && curDay < day)) {
    age -= 1;
  }
  if (!Number.isFinite(age) || age < 0 || age > 120) return '';
  const stage = age < 12 ? 'Niño' : age < 18 ? 'Adolescente' : 'Adulto';
  return `${age} ${age === 1 ? 'año' : 'años'} · ${stage}`;
}

export function computePackageProgress(attendedCount, packageSessions) {
  const attended = Math.max(0, Number(attendedCount) || 0);
  const total = Math.max(0, Number(packageSessions) || 0);
  if (total > 0) {
    return `${attended} de ${total}`;
  }
  return `Individual (${attended} asist.)`;
}

export function formatPackageShortLabel(packageNumber) {
  const n = Math.max(1, Math.floor(Number(packageNumber) || 1));
  return `Paquete #${n}`;
}

export function formatPackageLabel(packageNumber, totalSessions) {
  const short = formatPackageShortLabel(packageNumber);
  const total = Math.max(0, Math.floor(Number(totalSessions) || 0));
  if (total > 0) {
    return `${short} · ${total} ${total === 1 ? 'sesión' : 'sesiones'}`;
  }
  return `${short} · Individual`;
}

export function computePlanStatus(topic, activity) {
  const hasTopic = String(topic ?? '').trim() !== '';
  const hasActivity = String(activity ?? '').trim() !== '';
  return hasTopic && hasActivity ? 'Completo' : 'Por planificar';
}

export function computeSessionTitle(sessionNumber, topic, packageNumber) {
  const n = Number(sessionNumber) || 0;
  const p = Number(packageNumber) || 0;
  const cleanTopic = String(topic ?? '').trim();
  const basePrefix = n > 0 ? `S${n}` : 'Sesión';
  const prefix = p > 0 ? `P${p} · ${basePrefix}` : basePrefix;
  return cleanTopic ? `${prefix} · ${cleanTopic}` : `${prefix} · Por planificar`;
}

export function isSessionUnresolved(session) {
  return Boolean(
    session &&
      session.deletedAt == null &&
      (session.status === 'Pendiente' || session.status === 'Reprogramada'),
  );
}

export function todayUtcIso(nowMs = Date.now()) {
  return formatUtcDay(new Date(nowMs));
}

function formatUtcDay(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseStartUtc(startDate) {
  if (startDate) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(startDate).trim());
    if (match) {
      return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    }
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function skipSunday(date) {
  if (date.getUTCDay() === 0) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date;
}

export function suggestNextDate(baseDate, daysAhead = 2) {
  const d = parseStartUtc(baseDate);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  skipSunday(d);
  return formatUtcDay(d);
}

export function generatePlanDates(startDate, count, weeklyFrequency = 2) {
  const total = Math.max(0, Math.floor(Number(count) || 0));
  if (total === 0) return [];
  const freq = Math.min(Math.max(Math.floor(Number(weeklyFrequency) || 2), 1), 6);
  // Distribute weekly sessions cleanly across Mon-Sat (day offsets inside a 7-day cycle).
  const stepMap = {
    1: [7],
    2: [2, 5],
    3: [2, 2, 3],
    4: [1, 2, 2, 2],
    5: [1, 1, 2, 1, 2],
    6: [1, 1, 1, 1, 1, 2],
  };
  const steps = stepMap[freq] || [2, 5];
  const cursor = skipSunday(parseStartUtc(startDate));
  const dates = [];
  for (let i = 0; i < total; i++) {
    skipSunday(cursor);
    dates.push(formatUtcDay(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + steps[i % steps.length]);
  }
  return dates;
}

function pickMirroredPackage(packages, activePackageId) {
  if (!packages.length) return null;
  const byNumberDesc = [...packages].sort(
    (a, b) => (Number(b.packageNumber) || 0) - (Number(a.packageNumber) || 0),
  );
  const active = byNumberDesc.find((p) => p.status === 'Activo');
  if (active) return active;
  if (activePackageId) {
    const current = byNumberDesc.find((p) => String(p.id) === String(activePackageId));
    if (current) return current;
  }
  const nonCancelled = byNumberDesc.find((p) => p.status !== 'Cancelado');
  return nonCancelled || byNumberDesc[0];
}

export function syncPackageAndPatientProgress(storage, patientId, packageId, runtime) {
  if (!storage || !patientId) return;
  try {
    const execute = () => {
      const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
      const patient = storage.get('patients', patientId);
      if (!patient || patient.deletedAt != null) return;

      const patientSessions = (
        storage.find('sessions', {
          where: [{ field: 'patientId', op: 'eq', value: patientId }],
        }) || []
      ).filter((s) => s && s.deletedAt == null);

      const patientPackages = (
        storage.find('packages', {
          where: [{ field: 'patientId', op: 'eq', value: patientId }],
        }) || []
      ).filter((p) => p && p.deletedAt == null);

      // Legacy fallback when no package rows exist yet (pre-backfill),
      // or clear stale mirrored fields when the last package was deleted.
      if (patientPackages.length === 0) {
        if (patient.activePackageId) {
          storage.updateMany('patients', [
            {
              ...patient,
              id: patient.id,
              activePackageId: '',
              activePackageLabel: '',
              packageProgress: 'Sin paquete activo',
              updatedAt: now,
            },
          ]);
          return;
        }
        const attended = patientSessions.filter((s) => s.status === 'Asistió').length;
        const nextProgress = computePackageProgress(attended, patient.packageSessions);
        if (patient.packageProgress !== nextProgress) {
          storage.updateMany('patients', [
            { ...patient, id: patient.id, packageProgress: nextProgress, updatedAt: now },
          ]);
        }
        return;
      }

      const byNumberDesc = [...patientPackages].sort(
        (a, b) => (Number(b.packageNumber) || 0) - (Number(a.packageNumber) || 0),
      );
      const targetPkg =
        (packageId && byNumberDesc.find((p) => String(p.id) === String(packageId))) ||
        (patient.activePackageId &&
          byNumberDesc.find((p) => String(p.id) === String(patient.activePackageId))) ||
        byNumberDesc[0];

      const updatedPackages = patientPackages.map((p) => ({ ...p }));
      if (targetPkg) {
        const pkgSessions = patientSessions.filter(
          (s) => String(s.packageId || '') === String(targetPkg.id),
        );
        const attended = pkgSessions.filter((s) => s.status === 'Asistió').length;
        const unresolved = pkgSessions.filter(isSessionUnresolved).length;
        const total = Math.max(0, Number(targetPkg.totalSessions) || 0);
        const nextProgress = computePackageProgress(attended, total);

        let nextStatus = targetPkg.status;
        if (targetPkg.status !== 'Cancelado') {
          if (targetPkg.status === 'Activo' && total > 0 && attended >= total && unresolved === 0) {
            nextStatus = 'Completado';
          } else if (
            targetPkg.status === 'Completado' &&
            String(patient.activePackageId) === String(targetPkg.id) &&
            (unresolved > 0 || (total > 0 && attended < total))
          ) {
            nextStatus = 'Activo';
          }
        }

        if (targetPkg.progress !== nextProgress || targetPkg.status !== nextStatus) {
          const patch = {
            ...targetPkg,
            id: targetPkg.id,
            progress: nextProgress,
            status: nextStatus,
            updatedAt: now,
          };
          storage.updateMany('packages', [patch]);
          const idx = updatedPackages.findIndex((p) => String(p.id) === String(targetPkg.id));
          if (idx !== -1) updatedPackages[idx] = patch;
        }
      }

      const mirrored = pickMirroredPackage(updatedPackages, patient.activePackageId);
      if (mirrored) {
        const nextTotal = Math.max(0, Number(mirrored.totalSessions) || 0);
        const nextFreq = Math.min(Math.max(Math.floor(Number(mirrored.weeklyFrequency) || 2), 1), 6);
        const nextStart = mirrored.startDate || '';
        const nextLabel = mirrored.label || formatPackageLabel(mirrored.packageNumber, nextTotal);
        const nextProgress = mirrored.progress || computePackageProgress(0, nextTotal);

        const changed =
          String(patient.activePackageId || '') !== String(mirrored.id) ||
          String(patient.activePackageLabel || '') !== nextLabel ||
          Number(patient.packageSessions || 0) !== nextTotal ||
          Number(patient.weeklyFrequency || 2) !== nextFreq ||
          String(patient.startDate || '') !== nextStart ||
          String(patient.packageProgress || '') !== nextProgress;

        if (changed) {
          storage.updateMany('patients', [
            {
              ...patient,
              id: patient.id,
              activePackageId: mirrored.id,
              activePackageLabel: nextLabel,
              packageSessions: nextTotal,
              weeklyFrequency: nextFreq,
              startDate: nextStart,
              packageProgress: nextProgress,
              updatedAt: now,
            },
          ]);
        }
      }
    };

    if (typeof runtime?.lock === 'function') {
      runtime.lock(execute, 10000);
    } else {
      execute();
    }
  } catch (err) {
    runtime?.log?.('error', 'patients.syncPackageAndPatientProgress', {
      patientId,
      packageId,
      error: String(err),
    });
  }
}

export function syncPatientProgress(storage, patientId, runtime) {
  syncPackageAndPatientProgress(storage, patientId, null, runtime);
}
