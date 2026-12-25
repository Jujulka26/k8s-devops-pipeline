import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  name = '';
  email = '';
  password = '';
  readonly error = signal('');
  readonly success = signal('');
  readonly loading = signal(false);

  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  onRegister() {
    this.error.set('');
    this.success.set('');
    this.loading.set(true);
    this.auth.register(this.name, this.email, this.password).subscribe({
      next: () => {
        this.success.set('Registered! Redirecting to login...');
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err: HttpErrorResponse) => {
        // Only a 400 carries a message meant for the user
        this.error.set(
          err.status === 400 && typeof err.error === 'string'
            ? err.error
            : 'Registration failed. Please try again later.',
        );
        this.loading.set(false);
      },
    });
  }
}
