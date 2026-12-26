export function snippet(text, max = 90) {
  const clean = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

export function actorDisplayName(identity) {
  return identity?.user?.name || identity?.name || identity?.email || 'Sistema';
}

export function appendAuditLog({ storage, runtime, user, patientId, therapistId, eventType, description }) {
  if (!storage || !patientId || !therapistId) return;
  try {
    const now = typeof runtime?.now === 'function' ? runtime.now() : Date.now();
    const eventDate = new Date(now).toISOString().slice(0, 10);
    const id = typeof runtime?.uuid === 'function' ? runtime.uuid() : `aud_${now}`;
    const actorName = actorDisplayName(user);
    storage.insertMany('audit_logs', [
      {
        id,
        patientId,
        therapistId,
        eventDate,
        actorName,
        eventType,
        description,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  } catch {
    // Audit trail must never break the primary clinical write.
  }
}
