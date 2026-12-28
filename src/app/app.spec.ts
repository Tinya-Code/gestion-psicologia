import { TestBed } from '@angular/core/testing';
import { validateRbacManifest } from '@tinya-code/gas-admin-ui';

import { App } from './app';
import { appConfig } from './app.config';
import { RBAC_MANIFEST, schemas } from './schemas/registry';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: appConfig.providers,
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should declare a valid RBAC manifest with no errors', () => {
    const issues = validateRbacManifest(RBAC_MANIFEST);
    const errors = issues.filter((issue) => issue.severity === 'error');
    expect(errors).toEqual([]);
  });

  it('should register all clinical resources', () => {
    const ids = schemas.map((s) => s.id);
    expect(ids).toEqual([
      'dashboard',
      'patients',
      'packages',
      'sessions',
      'evolutions',
      'family_records',
      'recommendations',
      'audit_logs',
      'users',
    ]);
  });
});
