import { action } from '@tinya-code/gas-admin';
import {
  computePlanStatus,
  computeSessionTitle,
  formatPackageShortLabel,
  syncPackageAndPatientProgress,
} from '../lib/clinical-helpers.js';

const SEED_USERS = [
  {
    email: 'alejandroleonpedro7@gmail.com',
    name: 'Alejandro (Super Admin)',
    role: 'superadmin',
    specialty: 'Dirección Técnica',
    active: true,
    is_super_admin: true,
    tokenVersion: 1,
  },
  {
    email: 'directora@centroterapeutico.pe',
    name: 'Directora Clínica',
    role: 'admin',
    specialty: 'Dirección Clínica',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
  {
    email: 'karen@centroterapeutico.pe',
    name: 'Karen',
    role: 'staff',
    specialty: 'Terapia de Lenguaje',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
  {
    email: 'valeria@centroterapeutico.pe',
    name: 'Valeria',
    role: 'staff',
    specialty: 'Terapia de Conducta',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
  {
    email: 'zulema@centroterapeutico.pe',
    name: 'Zulema',
    role: 'staff',
    specialty: 'Psicología',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
  {
    email: 'anasofia@centroterapeutico.pe',
    name: 'Ana Sofía',
    role: 'staff',
    specialty: 'Atención y Concentración',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
  {
    email: 'yandira@centroterapeutico.pe',
    name: 'Yandira',
    role: 'staff',
    specialty: 'Terapia de Pareja',
    active: true,
    is_super_admin: false,
    tokenVersion: 1,
  },
];

const SEED_PATIENTS = [
  {
    ownerName: 'Karen',
    fullName: 'Mateo Rojas',
    birthDate: '2020-04-12',
    therapyType: 'Terapia de Lenguaje',
    diagnosis: 'Indicadores de dificultad en lenguaje expresivo',
    packageSessions: 8,
    weeklyFrequency: 2,
    startDate: '2026-12-01',
    generalGoal: 'Favorecer la comunicación funcional y ampliar el lenguaje expresivo.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-12-01', objective: 'Incrementar vocabulario funcional', topic: 'Vocabulario de objetos cotidianos', activity: 'Asociación de objetos reales con imágenes.', status: 'Asistió', feedback: 'Incluir oportunidades de comunicación espontánea.', observation: '' },
      { sessionNumber: 2, sessionDate: '2026-12-03', objective: 'Fortalecer comprensión verbal', topic: 'Seguimiento de instrucciones', activity: 'Juego de búsqueda y selección de objetos.', status: 'Asistió', feedback: '', observation: '' },
      { sessionNumber: 3, sessionDate: '2026-12-08', objective: 'Favorecer combinación de palabras', topic: 'Expansión de enunciados', activity: 'Describir acciones mediante láminas.', status: 'Asistió', feedback: '', observation: '' },
      { sessionNumber: 4, sessionDate: '2026-12-10', objective: 'Promover lenguaje espontáneo', topic: 'Acciones y verbos', activity: 'Secuencias de imágenes y preguntas abiertas.', status: 'Asistió', feedback: 'Dar mayor tiempo de respuesta.', observation: '' },
      { sessionNumber: 5, sessionDate: '2026-12-15', objective: 'Ampliar vocabulario', topic: 'Categorías semánticas', activity: 'Clasificación de tarjetas por categorías.', status: 'Pendiente', feedback: '', observation: '' },
    ],
  },
  {
    ownerName: 'Karen',
    fullName: 'Luciana Paredes',
    birthDate: '2015-08-21',
    therapyType: 'Terapia de Aprendizaje',
    diagnosis: 'Dificultades en lectoescritura',
    packageSessions: 16,
    weeklyFrequency: 2,
    startDate: '2026-11-20',
    generalGoal: 'Fortalecer la fluidez lectora y la comprensión de textos.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-11-20', objective: 'Reconocer sílabas trabadas', topic: 'Sílabas consonánticas', activity: 'Lectura de tarjetas y formación de palabras.', status: 'Asistió', feedback: '', observation: '' },
      { sessionNumber: 2, sessionDate: '2026-11-24', objective: 'Mejorar fluidez', topic: 'Lectura guiada', activity: 'Lectura repetida de párrafos breves.', status: 'Asistió', feedback: '', observation: '' },
    ],
  },
  {
    ownerName: 'Valeria',
    fullName: 'Thiago Salas',
    birthDate: '2018-02-05',
    therapyType: 'Terapia de Conducta',
    diagnosis: 'Dificultades de autorregulación',
    packageSessions: 8,
    weeklyFrequency: 3,
    startDate: '2026-12-02',
    generalGoal: 'Desarrollar estrategias de autorregulación y tolerancia a la frustración.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-12-02', objective: 'Identificar emociones', topic: 'Reconocimiento emocional', activity: 'Tarjetas de emociones y situaciones.', status: 'Asistió', feedback: '', observation: '' },
      { sessionNumber: 2, sessionDate: '2026-12-04', objective: 'Practicar estrategias de calma', topic: 'Herramientas de autorregulación', activity: 'Semáforo emocional y respiración.', status: 'Reprogramada', feedback: 'Precisar cómo se generalizará en casa.', observation: '' },
    ],
  },
  {
    ownerName: 'Zulema',
    fullName: 'Camila Torres',
    birthDate: '2012-06-17',
    therapyType: 'Psicología',
    diagnosis: 'Ansiedad',
    packageSessions: 8,
    weeklyFrequency: 2,
    startDate: '2026-12-01',
    generalGoal: 'Identificar señales de ansiedad y fortalecer recursos de afrontamiento.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-12-01', objective: 'Identificar señales corporales', topic: 'Ansiedad y cuerpo', activity: 'Mapa corporal de sensaciones.', status: 'Asistió', feedback: '', observation: '' },
    ],
  },
  {
    ownerName: 'Ana Sofía',
    fullName: 'Diego Mendoza',
    birthDate: '2010-09-09',
    therapyType: 'Atención y Concentración',
    diagnosis: 'Dificultades atencionales',
    packageSessions: 16,
    weeklyFrequency: 2,
    startDate: '2026-11-25',
    generalGoal: 'Fortalecer atención sostenida y control inhibitorio.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-11-25', objective: 'Entrenar atención sostenida', topic: 'Búsqueda visual', activity: 'Láminas de cancelación y búsqueda de estímulos.', status: 'Asistió', feedback: '', observation: '' },
    ],
  },
  {
    ownerName: 'Yandira',
    fullName: 'Rosa Delgado',
    birthDate: '1991-03-14',
    therapyType: 'Terapia de Pareja',
    diagnosis: 'Dificultades de comunicación',
    packageSessions: 0,
    weeklyFrequency: 1,
    startDate: '2026-12-05',
    generalGoal: 'Fortalecer comunicación asertiva y escucha activa.',
    active: true,
    sessions: [
      { sessionNumber: 1, sessionDate: '2026-12-05', objective: 'Reconocer patrones de comunicación', topic: 'Comunicación en pareja', activity: 'Ejercicio de escucha y validación.', status: 'Asistió', feedback: '', observation: '' },
    ],
  },
];

function todayIso(runtime) {
  const d = new Date(runtime.now());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const seedDemo = action('seed-demo', {
  access: ['root'],
  run({ db, storage, runtime }) {
    const counts = {
      users: { created: 0, skipped: 0 },
      patients: { created: 0, skipped: 0 },
      sessions: { created: 0, skipped: 0 },
      auditLogs: { created: 0, skipped: 0 },
    };

    // 1. Seed users (idempotent by email)
    const existingUsers = db.users.list({ size: 200 }).rows || [];
    const usersByEmail = new Map(existingUsers.map((u) => [String(u.email).trim().toLowerCase(), u]));
    const therapistIdByName = new Map();

    for (const u of SEED_USERS) {
      const key = u.email.trim().toLowerCase();
      let record = usersByEmail.get(key);
      if (record) {
        counts.users.skipped += 1;
      } else {
        record = db.users.create(u).data;
        usersByEmail.set(key, record);
        counts.users.created += 1;
      }
      therapistIdByName.set(u.name, String(record.id));
    }

    // 2. Seed patients (idempotent by fullName)
    const existingPatients = db.patients.list({ size: 200 }).rows || [];
    const patientsByName = new Map(existingPatients.map((p) => [String(p.fullName).trim().toLowerCase(), p]));

    const existingLogs = db.audit_logs.list({ size: 200 }).rows || [];
    const loggedPatientIds = new Set(
      existingLogs
        .filter((l) => l.eventType === 'Alta inicial')
        .map((l) => String(l.patientId))
    );

    const stamp = todayIso(runtime);

    for (const item of SEED_PATIENTS) {
      const therapistId = therapistIdByName.get(item.ownerName);
      if (!therapistId) continue;

      const pKey = item.fullName.trim().toLowerCase();
      let patientRecord = patientsByName.get(pKey);
      if (patientRecord) {
        counts.patients.skipped += 1;
      } else {
        const { ownerName: _owner, sessions: _sessions, ...patientData } = item;
        patientRecord = db.patients.create({ ...patientData, therapistId }).data;
        // Re-read so activePackageId populated by patientsHook.afterCreate is visible.
        patientRecord = db.patients.get(patientRecord.id) || patientRecord;
        patientsByName.set(pKey, patientRecord);
        counts.patients.created += 1;
      }

      const patientId = String(patientRecord.id);
      const activePackageId = String(patientRecord.activePackageId || '');
      const currentSessions = (
        storage
          ? storage.find('sessions', {
              where: [{ field: 'patientId', op: 'eq', value: patientId }],
            }) || []
          : (db.sessions.list({ size: 200 }).rows || []).filter(
              (s) => String(s.patientId) === patientId,
            )
      ).filter((s) => s && s.deletedAt == null);
      const sessionByNumber = new Map(
        currentSessions.map((s) => [Number(s.sessionNumber), s]),
      );

      // 3. Seed sessions (update auto-generated rows for Package #1 or create for Individual)
      for (const s of item.sessions) {
        const existing = sessionByNumber.get(Number(s.sessionNumber));
        if (existing) {
          const isPlaceholder =
            !String(existing.topic || '').trim() && !String(existing.activity || '').trim();
          if (isPlaceholder && storage) {
            storage.updateMany('sessions', [
              {
                ...existing,
                id: existing.id,
                sessionDate: s.sessionDate,
                objective: s.objective || '',
                topic: s.topic || '',
                activity: s.activity || '',
                status: s.status || 'Pendiente',
                planStatus: computePlanStatus(s.topic, s.activity),
                sessionTitle: computeSessionTitle(s.sessionNumber, s.topic, 1),
                feedback: s.feedback || '',
                observation: s.observation || '',
                updatedAt: runtime.now(),
              },
            ]);
            counts.sessions.created += 1;
          } else {
            counts.sessions.skipped += 1;
          }
        } else {
          db.sessions.create({
            ...s,
            patientId,
            therapistId,
            packageId: activePackageId,
            packageLabel: activePackageId ? formatPackageShortLabel(1) : '',
          });
          counts.sessions.created += 1;
        }
      }

      if (storage) {
        syncPackageAndPatientProgress(storage, patientId, activePackageId || null, runtime);
      }

      // 4. Seed initial audit log entry per patient
      if (loggedPatientIds.has(patientId)) {
        counts.auditLogs.skipped += 1;
      } else {
        db.audit_logs.create({
          patientId,
          therapistId,
          eventDate: stamp,
          actorName: 'Sistema',
          eventType: 'Alta inicial',
          description: 'Ficha creada (seed inicial)',
        });
        loggedPatientIds.add(patientId);
        counts.auditLogs.created += 1;
      }
    }

    return counts;
  },
});
