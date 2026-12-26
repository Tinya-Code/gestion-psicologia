import { hook } from '@tinya-code/gas-admin';
import { actorDisplayName, appendAuditLog, snippet } from '../lib/audit-helper.js';

export const familyRecordsHook = hook('family_records', {
  beforeCreate({ data, user }) {
    const name = actorDisplayName(user);
    if (data && !data.authorName && name !== 'Sistema') {
      data.authorName = name;
    }
  },
  afterCreate({ record, storage, runtime, user }) {
    if (!record) return;
    appendAuditLog({
      storage,
      runtime,
      user,
      patientId: record.patientId,
      therapistId: record.therapistId,
      eventType: 'Participación familiar',
      description: `Participación ${record.participationLevel}. ${snippet(record.homeAgreement)}`,
    });
  },
});
