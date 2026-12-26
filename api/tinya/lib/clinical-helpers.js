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

export function computePlanStatus(topic, activity) {
  const hasTopic = String(topic ?? '').trim() !== '';
  const hasActivity = String(activity ?? '').trim() !== '';
  return hasTopic && hasActivity ? 'Completo' : 'Por planificar';
}

export function computeSessionTitle(sessionNumber, topic) {
  const n = Number(sessionNumber) || 0;
  const cleanTopic = String(topic ?? '').trim();
  const prefix = n > 0 ? `S${n}` : 'Sesión';
  return cleanTopic ? `${prefix} · ${cleanTopic}` : `${prefix} · Por planificar`;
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

export function syncPatientProgress(storage, patientId, runtime) {
  if (!storage || !patientId) return;
  try {
    const patient = storage.get('patients', patientId);
    if (!patient || patient.deletedAt != null) return;
    const patientSessions =
      storage.find('sessions', {
        where: [{ field: 'patientId', op: 'eq', value: patientId }],
      }) || [];
    const attended = patientSessions.filter(
      (s) => s && s.deletedAt == null && s.status === 'Asistió',
    ).length;
    const nextProgress = computePackageProgress(attended, patient.packageSessions);
    if (patient.packageProgress !== nextProgress) {
      const update = () =>
        storage.updateMany('patients', [{ ...patient, id: patient.id, packageProgress: nextProgress }]);
      if (typeof runtime?.lock === 'function') {
        runtime.lock(update, 10000);
      } else {
        update();
      }
    }
  } catch (err) {
    runtime?.log?.('error', 'patients.syncProgress', {
      patientId,
      error: String(err),
    });
  }
}
