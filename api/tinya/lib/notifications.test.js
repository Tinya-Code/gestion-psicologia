import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { validateNotificationRule } from '@tinya-code/gas-admin';
import { sessions } from '../schemas/sessions.schema.js';

describe('sessions declarative notifications', () => {
  it('declares valid feedback notification rule with privacy-safe pushBody', () => {
    assert.ok(Array.isArray(sessions.notifications));
    assert.equal(sessions.notifications.length, 1);

    const rule = sessions.notifications[0];
    assert.deepEqual(validateNotificationRule(rule, 'sessions.notifications[0]'), []);
    assert.equal(rule.id, 'session-feedback');
    assert.equal(rule.on, 'afterUpdate');
    assert.equal(rule.recipientField, 'therapistId');
    assert.equal(rule.excludeActor, true);
    assert.deepEqual(rule.when, {
      field: 'feedback',
      changed: true,
      nonEmpty: true,
      actorRoles: ['admin', 'superadmin'],
    });
    assert.deepEqual(rule.channels, ['in_app', 'push']);
    // Lock-screen push copy must never expose patient name, diagnosis, or feedback text
    assert.ok(!String(rule.pushBody).includes('{feedback}'));
    assert.ok(!String(rule.pushBody).includes('{patientId}'));
    assert.ok(!String(rule.pushBody).includes('{observation}'));
  });
});
