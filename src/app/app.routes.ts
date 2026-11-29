import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ShellComponent } from './features/layout/shell.component';
import { ComingSoonComponent } from './features/shared/coming-soon.component';
import { UsersComponent } from './features/users/users.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'users', component: UsersComponent },
      { path: 'expenses', component: ComingSoonComponent, data: { title: 'My Expenses (Phase 3)' } },
      { path: 'approvals', component: ComingSoonComponent, data: { title: 'Approvals Queue (Phase 4)' } },
      { path: 'policies', component: ComingSoonComponent, data: { title: 'Approval Policies (Phase 3)' } },
      { path: 'categories', component: ComingSoonComponent, data: { title: 'Expense Categories (Phase 3)' } },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
