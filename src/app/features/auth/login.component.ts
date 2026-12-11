import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div class="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 shadow sm:p-8">
        <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
          Venta<span class="text-indigo-600 dark:text-indigo-400">Día</span>
        </h1>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Inicia sesión para registrar ventas y ver tu día.</p>

        <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
          <div>
            <label for="email" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" autocomplete="email"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="tu@negocio.com" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">Ingresa un correo válido.</p>
            }
          </div>
          <div>
            <label for="password" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Contraseña</label>
            <input id="password" type="password" formControlName="password" autocomplete="current-password"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="••••••••" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">La contraseña es obligatoria.</p>
            }
          </div>

          @if (error) {
            <p class="rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
          }

          <button type="submit" [disabled]="form.invalid || loading"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {{ loading ? 'Entrando…' : 'Entrar' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  loading = false;
  error = '';

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
      next: () => {
        this.loading = false;
        this.cdr.markForCheck();
        void this.router.navigate(['/dashboard']);
      },
      error: (err: unknown) => {
        this.loading = false;
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.error = 'Credenciales inválidas. Revisa tu correo y contraseña.';
        } else if (err instanceof HttpErrorResponse && err.status === 0) {
          this.error = 'No se pudo conectar con el servidor. Verifica que el backend esté corriendo en http://localhost:3000.';
        } else {
          this.error = 'No se pudo iniciar sesión. Inténtalo de nuevo.';
        }
        this.cdr.markForCheck();
      },
    });
  }
}
