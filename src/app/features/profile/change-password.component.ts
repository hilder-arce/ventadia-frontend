import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

/** La nueva debe ser distinta de la actual y coincidir con confirmar. */
const passwordMatchValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const current = group.get('currentPassword')?.value as string | undefined;
  const next = group.get('newPassword')?.value as string | undefined;
  const confirm = group.get('confirmPassword')?.value as string | undefined;
  if (current && next && current === next) {
    return { sameAsCurrent: true };
  }
  if (next && confirm && next !== confirm) {
    return { mismatch: true };
  }
  return null;
};

/**
 * Cambiar contraseña (/profile/change-password): actual, nueva
 * (mín. 8, con letra y número) y confirmar. POST /auth/change-password.
 * Al tener éxito la sesión se mantiene y se vuelve a /profile.
 */
@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="mx-auto w-full max-w-md">
      <h1 class="text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100">Cambiar contraseña</h1>
      <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Tu sesión se mantiene después del cambio.
      </p>

      <form [formGroup]="form" (ngSubmit)="submit()"
        class="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div class="space-y-4">
          <div>
            <label for="currentPassword" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Contraseña actual</label>
            <input id="currentPassword" type="password" formControlName="currentPassword"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
            @if (form.controls.currentPassword.touched && form.controls.currentPassword.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">La contraseña actual es obligatoria.</p>
            }
          </div>

          <div>
            <label for="newPassword" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Nueva contraseña</label>
            <input id="newPassword" type="password" formControlName="newPassword" autocomplete="new-password"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              placeholder="Mínimo 8 caracteres, con letra y número" />
            @if (form.controls.newPassword.touched && form.controls.newPassword.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">Mínimo 8 caracteres, con al menos una letra y un número.</p>
            }
          </div>

          <div>
            <label for="confirmPassword" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Confirmar nueva contraseña</label>
            <input id="confirmPassword" type="password" formControlName="confirmPassword" autocomplete="new-password"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
            @if (form.controls.confirmPassword.touched && form.controls.confirmPassword.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">Confirma la nueva contraseña.</p>
            }
          </div>

          @if (form.touched && form.hasError('sameAsCurrent')) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              La nueva contraseña debe ser distinta de la actual.
            </p>
          }
          @if (form.touched && form.hasError('mismatch')) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              La confirmación no coincide con la nueva contraseña.
            </p>
          }
        </div>

        <button type="submit" [disabled]="form.invalid || loading"
          class="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
          {{ loading ? 'Actualizando…' : 'Actualizar contraseña' }}
        </button>
      </form>
    </div>
  `,
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  loading = false;

  form = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/),
        ],
      ],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator },
  );

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.loading = true;
    this.cdr.markForCheck();
    this.auth
      .changePassword({ currentPassword: raw.currentPassword, newPassword: raw.newPassword })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.loading = false;
          this.toast.success('Contraseña actualizada');
          this.cdr.markForCheck();
          void this.router.navigate(['/profile']);
        },
        error: (err: unknown) => {
          this.loading = false;
          if (err instanceof HttpErrorResponse && err.status === 400) {
            this.toast.error(
              'La contraseña actual es incorrecta o la nueva no cumple los requisitos.',
            );
          } else {
            this.toast.error('No se pudo cambiar la contraseña. Inténtalo de nuevo.');
          }
          this.cdr.markForCheck();
        },
      });
  }
}
