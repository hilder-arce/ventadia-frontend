import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

/**
 * Registro de usuarios (A1). Solo OWNER: la ruta /users/register está
 * protegida con authGuard + ownerGuard y el enlace solo se muestra
 * cuando user.role === 'OWNER'. Usa AuthService.register()
 * (POST /auth/register) y no toca el login actual.
 */
@Component({
  selector: 'app-register-user',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="mx-auto w-full max-w-md">
      <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">Registrar usuario</h1>
      <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Solo el Dueño puede crear cuentas. El nuevo usuario podrá iniciar sesión con su correo y contraseña.
      </p>

      <div class="mt-6 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm border border-slate-200 dark:border-slate-800 sm:p-6">
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="name" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Nombre</label>
            <input id="name" type="text" formControlName="name" autocomplete="name"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="Nombre del vendedor" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">El nombre es obligatorio (mín. 2 caracteres).</p>
            }
          </div>

          <div>
            <label for="email" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" autocomplete="email"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="vendedor@negocio.com" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">Ingresa un correo válido.</p>
            }
          </div>

          <div>
            <label for="password" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Contraseña</label>
            <input id="password" type="password" formControlName="password" autocomplete="new-password"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="Mínimo 8 caracteres" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">La contraseña debe tener al menos 8 caracteres.</p>
            }
          </div>

          <div>
            <label for="role" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Rol</label>
            <select id="role" formControlName="role"
              class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none">
              <option value="SELLER">Vendedor</option>
              <option value="OWNER">Dueño</option>
            </select>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">El Vendedor vende y consulta reportes. El Dueño además gestiona productos y usuarios.</p>
          </div>

          @if (error) {
            <p class="rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
          }
          @if (success) {
            <p class="rounded-lg bg-green-50 dark:bg-emerald-950 px-3 py-2 text-sm text-green-700">{{ success }}</p>
          }

          <button type="submit" [disabled]="form.invalid || loading"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {{ loading ? 'Creando usuario…' : 'Crear usuario' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class RegisterUserComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  loading = false;
  error = '';
  success = '';

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['SELLER' as 'OWNER' | 'SELLER', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.success = '';
    this.cdr.markForCheck();
    this.auth
      .register(this.form.getRawValue())
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
      next: (user) => {
        this.loading = false;
        this.success = `Usuario ${user.name} (${user.email}) creado como ${user.role === 'OWNER' ? 'Dueño' : 'Vendedor'}. Ya puede iniciar sesión.`;
        this.form.reset({ name: '', email: '', password: '', role: 'SELLER' });
        this.cdr.markForCheck();
      },
      error: (err: unknown) => {
        this.loading = false;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.error = 'Ese correo ya está registrado. Usa otro correo.';
        } else if (err instanceof HttpErrorResponse && err.status === 403) {
          this.error = 'Solo el Dueño puede registrar usuarios.';
        } else if (err instanceof HttpErrorResponse && err.status === 400) {
          this.error = 'Revisa los datos: correo válido y contraseña de al menos 8 caracteres.';
        } else if (err instanceof HttpErrorResponse && err.status === 0) {
          this.error = 'No se pudo conectar con el servidor. Verifica que el backend esté corriendo.';
        } else {
          this.error = 'No se pudo crear el usuario. Inténtalo de nuevo.';
        }
        this.cdr.markForCheck();
      },
    });
  }
}
