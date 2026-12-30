import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeDeleteImpact,
  createEngine,
  validateOnDeleteRule,
} from '@tinya-code/gas-admin';
import { users } from '../schemas/users.schema.js';
import { patients } from '../schemas/patients.schema.js';
import { packages } from '../schemas/packages.schema.js';
import { sessions } from '../schemas/sessions.schema.js';
import { evolutions } from '../schemas/evolutions.schema.js';
import { family_records } from '../schemas/family_records.schema.js';
import { recommendations } from '../schemas/recommendations.schema.js';
import { syncPackageAndPatientProgress } from './clinical-helpers.js';

function createMemoryStorage() {
  const tables = new Map();
  const ensure = (t) => {
    if (!tables.has(t)) tables.set(t, []);
    return tables.get(t);
  };
  return {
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
          } else if (w.op === 'neq') {
            rows = rows.filter((r) => String(r[w.field]) !== String(w.value));
          } else if (w.op === 'in' && Array.isArray(w.value)) {
            const set = new Set(w.value.map(String));
            rows = rows.filter((r) => set.has(String(r[w.field])));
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
      for (const patch of items) {
        const idx = list.findIndex((r) => String(r.id) === String(patch.id));
        if (idx !== -1) list[idx] = { ...list[idx], ...patch };
      }
    },
    deleteMany(table, ids) {
      const idSet = new Set(ids.map(String));
      const list = ensure(table);
      tables.set(
        table,
        list.filter((r) => !idSet.has(String(r.id))),
      );
    },
  };
}

function createRuntime() {
  const props = new Map([
    ['key:test-root-key-123456', JSON.stringify({ role: 'root', scopes: ['*'] })],
  ]);
  let seq = 1;
  return {
    now: () => 1760000000000 + seq++,
    uuid: () => `uuid-${seq++}`,
    lock: (fn) => fn(),
    log: () => {},
    props: {
      get: (k) => props.get(k) ?? null,
      set: (k, v) => props.set(k, v),
    },
    cache: {
      get: () => null,
      set: () => {},
      del: () => {},
    },
    sha256: (s) => String(s),
    hmacSha256: (s) => String(s),
    timeBudgetMs: 25000,
  };
}

const ALL_SCHEMAS = [
  users,
  patients,
  packages,
  sessions,
  evolutions,
  family_records,
  recommendations,
];

function makeManifest() {
  const resources = {};
  for (const s of ALL_SCHEMAS) {
    resources[s.name] = {
      nombre: s.name,
      schema: s,
      actions: {
        list: { nombre: 'list' },
        get: { nombre: 'get' },
        create: { nombre: 'create' },
        update: { nombre: 'update' },
        delete: { nombre: 'delete' },
        deleteImpact: { nombre: 'deleteImpact' },
        bulk: { nombre: 'bulk' },
      },
    };
  }
  return {
    resources,
    auth: { roles: ['staff', 'admin', 'superadmin'], usersResource: 'users' },
  };
}

function callRpc(engine, resource, action, params) {
  return engine.handle(
    {
      query: {},
      rawBody: JSON.stringify({
        v: 1,
        key: 'test-root-key-123456',
        r: resource,
        a: action,
        params,
      }),
    },
    'POST',
  );
}

describe('clinical referential integrity rules', () => {
  it('all declared onDelete rules pass schema validation', () => {
    const validTargets = new Set([
      ...ALL_SCHEMAS.map((s) => s.name),
      'system_notifications',
      'system_push_tokens',
    ]);
    for (const s of ALL_SCHEMAS) {
      if (!Array.isArray(s.onDelete)) continue;
      for (const [idx, rule] of s.onDelete.entries()) {
        assert.deepEqual(
          validateOnDeleteRule(rule, `${s.name}.onDelete[${idx}]`, validTargets),
          [],
        );
      }
    }
  });

  it('blocks deleting a therapist with assigned patients and cascades tokens/notifications otherwise', () => {
    const storage = createMemoryStorage();
    const runtime = createRuntime();
    const manifest = makeManifest();
    const engine = createEngine({ manifest, runtime, storage });

    storage.insertMany('users', [
      { id: 'u-busy', email: 'busy@x.com', name: 'Busy', role: 'staff', deletedAt: null },
      { id: 'u-free', email: 'free@x.com', name: 'Free', role: 'staff', deletedAt: null },
    ]);
    storage.insertMany('patients', [
      { id: 'p-1', therapistId: 'u-busy', fullName: 'Ana', deletedAt: null },
    ]);
    storage.insertMany('system_push_tokens', [
      { id: 'tok-1', userId: 'u-free', token: 'fcm-1', createdAt: 1, updatedAt: 1 },
    ]);
    storage.insertMany('system_notifications', [
      { id: 'n-1', recipientId: 'u-free', resource: 'sessions', recordId: 's-9', type: 't', title: 'T', createdAt: 1 },
    ]);

    const blocked = callRpc(engine, 'users', 'delete', { id: 'u-busy' });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.error.code, 'CONFLICT');

    const ok = callRpc(engine, 'users', 'delete', { id: 'u-free' });
    assert.equal(ok.ok, true);
    assert.ok(storage.get('users', 'u-free').deletedAt !== null);
    assert.equal(storage.get('system_push_tokens', 'tok-1'), null);
    assert.equal(storage.get('system_notifications', 'n-1'), null);
  });

  it('blocks deleting a package with attended/absent sessions; cascades pending sessions and clears activePackageId', () => {
    const storage = createMemoryStorage();
    const runtime = createRuntime();
    const manifest = makeManifest();
    const engine = createEngine({ manifest, runtime, storage });

    storage.insertMany('patients', [
      {
        id: 'p-1',
        therapistId: 'u-1',
        fullName: 'Lucas',
        activePackageId: 'pkg-clean',
        activePackageLabel: 'Paquete #1 · 2 sesiones',
        packageProgress: '0 de 2',
        deletedAt: null,
      },
    ]);
    storage.insertMany('packages', [
      { id: 'pkg-att', patientId: 'p-1', therapistId: 'u-1', packageNumber: 1, deletedAt: null },
      { id: 'pkg-clean', patientId: 'p-2', therapistId: 'u-1', packageNumber: 1, deletedAt: null },
    ]);
    storage.insertMany('patients', [
      {
        id: 'p-2',
        therapistId: 'u-1',
        fullName: 'Mia',
        activePackageId: 'pkg-clean',
        activePackageLabel: 'Paquete #1 · 1 sesión',
        packageProgress: '0 de 1',
        deletedAt: null,
      },
    ]);
    storage.insertMany('sessions', [
      { id: 's-att', patientId: 'p-1', packageId: 'pkg-att', status: 'Asistió', deletedAt: null },
      { id: 's-pen', patientId: 'p-2', packageId: 'pkg-clean', status: 'Pendiente', deletedAt: null },
    ]);

    const blocked = callRpc(engine, 'packages', 'delete', { id: 'pkg-att' });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.error.code, 'CONFLICT');

    const ok = callRpc(engine, 'packages', 'delete', { id: 'pkg-clean' });
    assert.equal(ok.ok, true);
    assert.ok(storage.get('sessions', 's-pen').deletedAt !== null);

    syncPackageAndPatientProgress(storage, 'p-2', null, runtime);
    const p2 = storage.get('patients', 'p-2');
    assert.equal(p2.activePackageId, '');
    assert.equal(p2.activePackageLabel, '');
    assert.equal(p2.packageProgress, 'Sin paquete activo');
  });

  it('blocks deleting a patient with attended sessions or evolutions; cascades clean patient tree + notifications', () => {
    const storage = createMemoryStorage();
    const runtime = createRuntime();
    const manifest = makeManifest();
    const engine = createEngine({ manifest, runtime, storage });

    storage.insertMany('patients', [
      { id: 'p-evo', therapistId: 'u-1', fullName: 'Con Evolución', deletedAt: null },
      { id: 'p-att', therapistId: 'u-1', fullName: 'Con Asistencia', deletedAt: null },
      { id: 'p-clean', therapistId: 'u-1', fullName: 'Limpio', deletedAt: null },
    ]);
    storage.insertMany('evolutions', [
      { id: 'e-1', patientId: 'p-evo', deletedAt: null },
    ]);
    storage.insertMany('sessions', [
      { id: 's-att', patientId: 'p-att', status: 'Asistió', deletedAt: null },
      { id: 's-clean', patientId: 'p-clean', packageId: 'pkg-c', status: 'Pendiente', deletedAt: null },
    ]);
    storage.insertMany('packages', [
      { id: 'pkg-c', patientId: 'p-clean', therapistId: 'u-1', packageNumber: 1, deletedAt: null },
    ]);
    storage.insertMany('family_records', [
      { id: 'f-1', patientId: 'p-clean', deletedAt: null },
    ]);
    storage.insertMany('recommendations', [
      { id: 'r-1', patientId: 'p-clean', deletedAt: null },
    ]);
    storage.insertMany('system_notifications', [
      { id: 'n-s', recipientId: 'u-1', resource: 'sessions', recordId: 's-clean', type: 't', title: 'T', createdAt: 1 },
      { id: 'n-other', recipientId: 'u-1', resource: 'patients', recordId: 's-clean', type: 't', title: 'Keep', createdAt: 1 },
    ]);

    assert.equal(callRpc(engine, 'patients', 'delete', { id: 'p-evo' }).error.code, 'CONFLICT');
    assert.equal(callRpc(engine, 'patients', 'delete', { id: 'p-att' }).error.code, 'CONFLICT');

    const impact = analyzeDeleteImpact({ resource: 'patients', id: 'p-clean', manifest, storage });
    assert.equal(impact.allowed, true);
    assert.deepEqual(impact.cascade, [
      { resource: 'packages', count: 1 },
      { resource: 'sessions', count: 1 },
      { resource: 'family_records', count: 1 },
      { resource: 'recommendations', count: 1 },
      { resource: 'system_notifications', count: 1 },
    ]);

    const ok = callRpc(engine, 'patients', 'delete', { id: 'p-clean' });
    assert.equal(ok.ok, true);
    assert.ok(storage.get('packages', 'pkg-c').deletedAt !== null);
    assert.ok(storage.get('sessions', 's-clean').deletedAt !== null);
    assert.ok(storage.get('family_records', 'f-1').deletedAt !== null);
    assert.ok(storage.get('recommendations', 'r-1').deletedAt !== null);
    assert.equal(storage.get('system_notifications', 'n-s'), null);
    assert.notEqual(storage.get('system_notifications', 'n-other'), null);
  });

  it('cascades session notifications when deleting a single session', () => {
    const storage = createMemoryStorage();
    const runtime = createRuntime();
    const manifest = makeManifest();
    const engine = createEngine({ manifest, runtime, storage });

    storage.insertMany('sessions', [
      { id: 's-1', patientId: 'p-1', status: 'Pendiente', deletedAt: null },
    ]);
    storage.insertMany('system_notifications', [
      { id: 'n-1', recipientId: 'u-1', resource: 'sessions', recordId: 's-1', type: 't', title: 'T', createdAt: 1 },
      { id: 'n-2', recipientId: 'u-1', resource: 'sessions', recordId: 's-2', type: 't', title: 'Keep', createdAt: 1 },
    ]);

    const ok = callRpc(engine, 'sessions', 'delete', { id: 's-1' });
    assert.equal(ok.ok, true);
    assert.equal(storage.get('system_notifications', 'n-1'), null);
    assert.notEqual(storage.get('system_notifications', 'n-2'), null);
  });
});
