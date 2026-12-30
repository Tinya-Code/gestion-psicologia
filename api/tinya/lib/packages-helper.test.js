import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  computeSessionTitle,
  syncPackageAndPatientProgress,
} from './clinical-helpers.js';
import { createPackageAndSessions } from './packages-helper.js';
import { patientsHook } from '../hooks/patients.hook.js';
import { packagesHook } from '../hooks/packages.hook.js';
import { sessionsHook } from '../hooks/sessions.hook.js';
import { renewPatientPackage } from '../actions/patients-renew.action.js';
import { backfillPackages } from '../actions/packages-backfill.action.js';
import { duplicateSession } from '../actions/sessions-duplicate.action.js';

function createMemoryStorage() {
  const tables = new Map();
  const ensure = (t) => {
    if (!tables.has(t)) tables.set(t, []);
    return tables.get(t);
  };
  return {
    tables,
    get(table, id) {
      const row = ensure(table).find((r) => String(r.id) === String(id));
      return row ? { ...row } : null;
    },
    find(table, query = {}) {
      let rows = [...ensure(table)];
      if (Array.isArray(query.where)) {
        for (const w of query.where) {
          if (w.op === 'eq') {
            rows = rows.filter((r) => String(r[w.field]) === String(w.value));
          }
        }
      }
      return rows.map((r) => ({ ...r }));
    },
    insertMany(table, items) {
      const list = ensure(table);
      for (const item of items) {
        list.push({ ...item });
      }
    },
    updateMany(table, items) {
      const list = ensure(table);
      for (const item of items) {
        const idx = list.findIndex((r) => String(r.id) === String(item.id));
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...item };
        }
      }
    },
  };
}

function createMockRuntime() {
  let seq = 0;
  let lockCalls = 0;
  let lockDepth = 0;
  const nowMs = Date.UTC(2026, 11, 1, 12, 0, 0);
  return {
    now: () => nowMs,
    uuid: () => `id_${++seq}`,
    log: () => {},
    get lockCalls() {
      return lockCalls;
    },
    lock(fn) {
      if (lockDepth === 0) lockCalls += 1;
      lockDepth += 1;
      try {
        return fn();
      } finally {
        lockDepth -= 1;
      }
    },
  };
}

function createMockDb(storage, runtime, hooksByResource) {
  const makeResource = (name) => ({
    get(id) {
      return storage.get(name, id);
    },
    list() {
      const rows = storage.find(name, {}).filter((r) => r.deletedAt == null);
      return { rows };
    },
    create(input, ctx = {}) {
      const data = { id: runtime.uuid(), deletedAt: null, ...input };
      const rawHook = hooksByResource[name];
      const hook = rawHook?.defs || rawHook?.def || rawHook;
      hook?.beforeCreate?.({ data, storage, runtime, user: ctx.user });
      storage.insertMany(name, [data]);
      hook?.afterCreate?.({ record: data, storage, runtime, user: ctx.user });
      return { data: storage.get(name, data.id) };
    },
    update(id, patch, ctx = {}) {
      const previous = storage.get(name, id);
      const data = { ...patch };
      const rawHook = hooksByResource[name];
      const hook = rawHook?.defs || rawHook?.def || rawHook;
      hook?.beforeUpdate?.({ data, record: previous, storage, runtime, user: ctx.user });
      const next = { ...previous, ...data };
      storage.updateMany(name, [next]);
      hook?.afterUpdate?.({ record: next, previous, storage, runtime, user: ctx.user });
      return { data: next };
    },
  });
  return {
    patients: makeResource('patients'),
    packages: makeResource('packages'),
    sessions: makeResource('sessions'),
  };
}

const renewPatientPackageDef = renewPatientPackage.def || renewPatientPackage;
const backfillPackagesDef = backfillPackages.def || backfillPackages;
const duplicateSessionDef = duplicateSession.def || duplicateSession;

const staffUser = { id: 'usr_karen', name: 'Karen', role: 'staff', is_super_admin: false };

describe('packages & renewals (Option 3)', () => {
  it('creates Package #1 + N sessions in one outer lock and mirrors fields on patient', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Mateo Rojas',
        birthDate: '2020-04-12',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Lenguaje',
        generalGoal: 'Comunicación funcional',
        packageSessions: 8,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    const pkgs = storage.find('packages', {});
    const sessions = storage.find('sessions', {});
    assert.equal(pkgs.length, 1);
    assert.equal(pkgs[0].packageNumber, 1);
    assert.equal(pkgs[0].label, 'Paquete #1 · 8 sesiones');
    assert.equal(pkgs[0].status, 'Activo');
    assert.equal(pkgs[0].progress, '0 de 8');
    assert.equal(sessions.length, 8);
    assert.equal(sessions[0].packageId, pkgs[0].id);
    assert.equal(sessions[0].packageLabel, 'Paquete #1');
    assert.equal(sessions[0].sessionTitle, 'P1 · S1 · Por planificar');
    assert.equal(patient.activePackageId, pkgs[0].id);
    assert.equal(patient.packageProgress, '0 de 8');
    assert.equal(runtime.lockCalls, 1, 'Expected single outer lock cycle');
  });

  it('blocks renewal (Option 3) while active package has Pendiente or Reprogramada sessions', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Sofía Pérez',
        birthDate: '2019-05-01',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Lenguaje',
        generalGoal: 'Articulación',
        packageSessions: 2,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    // Mark session 1 as Asistió, leave session 2 as Pendiente.
    const sessions = storage.find('sessions', {});
    db.sessions.update(sessions[0].id, { status: 'Asistió' }, { user: staffUser });

    assert.throws(
      () =>
        renewPatientPackageDef.run({
          input: { id: patient.id, totalSessions: '12', weeklyFrequency: '2', startDate: '2026-12-15' },
          user: staffUser,
          storage,
          runtime,
        }),
      (err) => err.code === 'CONFLICT' && /1 sesión pendiente o reprogramada/.test(err.message),
    );

    // Even Reprogramada must block renewal.
    db.sessions.update(sessions[1].id, { status: 'Reprogramada' }, { user: staffUser });
    assert.throws(
      () =>
        renewPatientPackageDef.run({
          input: { id: patient.id, totalSessions: 12, weeklyFrequency: 2, startDate: '2026-12-15' },
          user: staffUser,
          storage,
          runtime,
        }),
      (err) => err.code === 'CONFLICT',
    );
  });

  it('renews cleanly once all sessions are Asistió or Faltó without cross-package bleed', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Luciana Paredes',
        birthDate: '2015-08-21',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Aprendizaje',
        generalGoal: 'Fluidez lectora',
        packageSessions: 2,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    const p1Sessions = storage.find('sessions', {});
    db.sessions.update(p1Sessions[0].id, { status: 'Asistió' }, { user: staffUser });
    db.sessions.update(p1Sessions[1].id, { status: 'Faltó' }, { user: staffUser });

    const renewed = renewPatientPackageDef.run({
      input: {
        id: patient.id,
        totalSessions: '12',
        weeklyFrequency: '3',
        startDate: '2026-12-15',
        notes: 'Continúa segundo ciclo',
      },
      user: staffUser,
      storage,
      runtime,
    });

    const pkgs = storage.find('packages', {}).sort((a, b) => a.packageNumber - b.packageNumber);
    assert.equal(pkgs.length, 2);
    assert.equal(pkgs[0].status, 'Completado');
    assert.equal(pkgs[0].progress, '1 de 2');
    assert.equal(pkgs[1].status, 'Activo');
    assert.equal(pkgs[1].packageNumber, 2);
    assert.equal(pkgs[1].progress, '0 de 12');
    assert.equal(renewed.sessionsCreated, 12);

    const updatedPatient = storage.get('patients', patient.id);
    assert.equal(updatedPatient.activePackageId, pkgs[1].id);
    assert.equal(updatedPatient.packageSessions, 12);
    assert.equal(updatedPatient.packageProgress, '0 de 12');

    // Marking 1 session in Package #2 as Asistió shows '1 de 12', NOT '2 de 12'.
    const p2Sessions = storage
      .find('sessions', {})
      .filter((s) => s.packageId === pkgs[1].id);
    assert.equal(p2Sessions[0].sessionTitle, 'P2 · S1 · Por planificar');
    db.sessions.update(p2Sessions[0].id, { status: 'Asistió' }, { user: staffUser });
    assert.equal(storage.get('packages', pkgs[1].id).progress, '1 de 12');
    assert.equal(storage.get('patients', patient.id).packageProgress, '1 de 12');
  });

  it('auto-completes when all sessions attend and reverts if Asistió is undone', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Diego Mendoza',
        birthDate: '2010-09-09',
        therapistId: 'usr_karen',
        therapyType: 'Psicología',
        generalGoal: 'Atención sostenida',
        packageSessions: 2,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    const pkgId = patient.activePackageId;
    const sessions = storage.find('sessions', {});
    db.sessions.update(sessions[0].id, { status: 'Asistió' }, { user: staffUser });
    assert.equal(storage.get('packages', pkgId).status, 'Activo');

    db.sessions.update(sessions[1].id, { status: 'Asistió' }, { user: staffUser });
    assert.equal(storage.get('packages', pkgId).status, 'Completado');
    assert.equal(storage.get('packages', pkgId).progress, '2 de 2');

    // Revert session 2 back to Pendiente -> package reverts to Activo.
    db.sessions.update(sessions[1].id, { status: 'Pendiente' }, { user: staffUser });
    assert.equal(storage.get('packages', pkgId).status, 'Activo');
    assert.equal(storage.get('packages', pkgId).progress, '1 de 2');
  });

  it('allows renewing after explicitly cancelling an active package with unresolved sessions', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Camila Torres',
        birthDate: '2012-06-17',
        therapistId: 'usr_karen',
        therapyType: 'Psicología',
        generalGoal: 'Ansiedad',
        packageSessions: 4,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    db.packages.update(patient.activePackageId, { status: 'Cancelado' }, { user: staffUser });

    const res = createPackageAndSessions({
      storage,
      runtime,
      user: staffUser,
      patient: storage.get('patients', patient.id),
      totalSessions: 8,
      weeklyFrequency: 2,
      startDate: '2026-12-20',
    });
    assert.equal(res.pkg.packageNumber, 2);
    assert.equal(res.pkg.status, 'Activo');
    assert.equal(res.sessionsCreated, 8);
  });

  it('strips plan fields on direct patient update so packages stays single source of truth', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Thiago Salas',
        birthDate: '2018-02-05',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Conducta',
        generalGoal: 'Autorregulación',
        packageSessions: 8,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    db.patients.update(
      patient.id,
      {
        generalGoal: 'Nuevo objetivo',
        packageSessions: 24,
        weeklyFrequency: 5,
        startDate: '2027-01-01',
        packageProgress: '99 de 99',
      },
      { user: staffUser },
    );

    const after = storage.get('patients', patient.id);
    assert.equal(after.generalGoal, 'Nuevo objetivo');
    assert.equal(after.packageSessions, 8);
    assert.equal(after.weeklyFrequency, 2);
    assert.equal(after.startDate, '2026-12-01');
    assert.equal(after.packageProgress, '0 de 8');
  });

  it('duplicates session scoped to source packageId and package session numbering', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Rosa Delgado',
        birthDate: '1991-03-14',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Pareja',
        generalGoal: 'Comunicación',
        packageSessions: 2,
        weeklyFrequency: 2,
        startDate: '2026-12-01',
        active: true,
      },
      { user: staffUser },
    );

    const s1 = storage.find('sessions', {})[0];
    db.sessions.update(s1.id, { topic: 'Escucha activa', activity: 'Role play' }, { user: staffUser });

    const duplicated = duplicateSessionDef.run({
      input: { id: s1.id },
      user: staffUser,
      db,
      storage,
    });
    assert.equal(duplicated.packageId, patient.activePackageId);
    assert.equal(duplicated.packageLabel, 'Paquete #1');
    assert.equal(duplicated.sessionNumber, 3);
    assert.equal(duplicated.sessionTitle, 'P1 · S3 · Escucha activa');
  });

  it('runs packages.backfill idempotently for legacy patients and sessions', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    storage.insertMany('patients', [
      {
        id: 'pat_legacy',
        therapistId: 'usr_karen',
        fullName: 'Paciente Legacy',
        packageSessions: 4,
        weeklyFrequency: 2,
        startDate: '2026-11-01',
        active: true,
        deletedAt: null,
      },
    ]);
    storage.insertMany('sessions', [
      {
        id: 'ses_legacy_1',
        patientId: 'pat_legacy',
        therapistId: 'usr_karen',
        sessionNumber: 1,
        topic: 'Inicial',
        status: 'Asistió',
        packageId: '',
        deletedAt: null,
      },
    ]);

    const first = backfillPackagesDef.run({ storage, runtime });
    assert.deepEqual(first, {
      packagesCreated: 1,
      sessionsLinked: 1,
      patientsUpdated: 1,
      skipped: 0,
    });
    assert.equal(storage.get('sessions', 'ses_legacy_1').packageLabel, 'Paquete #1');
    assert.equal(
      storage.get('sessions', 'ses_legacy_1').sessionTitle,
      computeSessionTitle(1, 'Inicial', 1),
    );
    assert.equal(storage.get('patients', 'pat_legacy').packageProgress, '1 de 4');

    const second = backfillPackagesDef.run({ storage, runtime });
    assert.deepEqual(second, {
      packagesCreated: 0,
      sessionsLinked: 0,
      patientsUpdated: 0,
      skipped: 1,
    });

    // Verify helper export keeps working
    syncPackageAndPatientProgress(storage, 'pat_legacy', null, runtime);
    assert.equal(storage.get('patients', 'pat_legacy').packageProgress, '1 de 4');
  });

  it('creates sessions with exact dates, startTime, and +45 min endTime from schedule', () => {
    const storage = createMemoryStorage();
    const runtime = createMockRuntime();
    const db = createMockDb(storage, runtime, {
      patients: patientsHook,
      packages: packagesHook,
      sessions: sessionsHook,
    });

    const { data: patient } = db.patients.create(
      {
        fullName: 'Valentina Castro',
        birthDate: '2019-07-10',
        therapistId: 'usr_karen',
        therapyType: 'Terapia de Lenguaje',
        generalGoal: 'Comunicación funcional',
        packageSessions: 2,
        weeklyFrequency: 2,
        startDate: '2026-12-28',
        schedule: [
          { date: '2026-12-28', startTime: '09:30' },
          { date: '2026-12-30', startTime: '11:00' },
        ],
        active: true,
      },
      { user: staffUser },
    );

    const sessions = storage.find('sessions', {}).sort((a, b) => a.sessionNumber - b.sessionNumber);
    assert.equal(sessions.length, 2);
    assert.equal(sessions[0].sessionDate, '2026-12-28');
    assert.equal(sessions[0].startTime, '09:30');
    assert.equal(sessions[0].endTime, '10:15');
    assert.equal(sessions[1].sessionDate, '2026-12-30');
    assert.equal(sessions[1].startTime, '11:00');
    assert.equal(sessions[1].endTime, '11:45');

    // Updating startTime via sessionsHook recalculates endTime (+45 min) when omitted.
    db.sessions.update(sessions[0].id, { startTime: '13:15' }, { user: staffUser });
    assert.equal(storage.get('sessions', sessions[0].id).endTime, '14:00');
    assert.equal(Array.isArray(storage.get('packages', patient.activePackageId).schedule), true);

    // Explicit custom endTime (e.g. 60 min evaluation) is preserved.
    db.sessions.update(
      sessions[0].id,
      { startTime: '09:30', endTime: '10:30' },
      { user: staffUser },
    );
    assert.equal(storage.get('sessions', sessions[0].id).startTime, '09:30');
    assert.equal(storage.get('sessions', sessions[0].id).endTime, '10:30');

    // Invalid time range (endTime <= startTime) is rejected.
    assert.throws(
      () =>
        db.sessions.update(
          sessions[0].id,
          { startTime: '10:30', endTime: '10:00' },
          { user: staffUser },
        ),
      (err) => err.code === 'VALIDATION_FAILED',
    );
  });
});
