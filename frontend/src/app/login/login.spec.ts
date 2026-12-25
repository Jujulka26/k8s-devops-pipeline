import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router'; // 1. Import provideRouter 

import { HttpErrorResponse } from '@angular/common/http';
import { throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])] // 2. Add this empty router provider
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show an error and unlock the button when the password is wrong', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'login').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );
    component.onLogin();
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.error')?.textContent).toContain('Invalid email or password.');
    expect(page.querySelector('button')?.disabled).toBe(false);
  });
});
