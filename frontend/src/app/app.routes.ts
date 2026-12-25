import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Register } from './register/register';
import { Main } from './main/main';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'main', component: Main, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' },
];
