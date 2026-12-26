import { TestBed } from '@angular/core/testing';

import { appConfig } from '../../app.config';
import { ClinicLoginComponent } from './clinic-login.component';

describe('ClinicLoginComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClinicLoginComponent],
      providers: appConfig.providers,
    }).compileComponents();
  });

  it('renders only the Google sign-in button with no password inputs', () => {
    const fixture = TestBed.createComponent(ClinicLoginComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('#btn-login-google')).not.toBeNull();
    expect(el.querySelectorAll('input').length).toBe(0);
    expect(el.textContent).toContain('Gestión Terapéutica');
  });

  it('renders the WhatsApp support link pointing to 51924932128', () => {
    const fixture = TestBed.createComponent(ClinicLoginComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const supportLink = el.querySelector('a[href*="wa.me"]');
    expect(supportLink).not.toBeNull();
    expect(supportLink?.getAttribute('href')).toContain('51924932128');
  });
});
