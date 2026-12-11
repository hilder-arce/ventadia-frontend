import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { User } from '../../shared/models/user.model';
import { formatDateTimeInLima } from '../../shared/utils/date-lima';

/**
 * Mi perfil (/profile): muestra nombre, email, rol (no editable) y
 * fecha de creación; permite editar el nombre (PATCH /users/me).
 * Al guardar, el header se actualiza solo vía AuthService.currentUser.
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="mx-auto w-full max-w-xl">
      <h1 class="text-xl font-bold text-slate-900 sm:text-2xl dark:text-slate-100">Mi perfil</h1>
      <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Tu información de cuenta en VentaDía.</p>

      @if (loading === true) {
        <p class="mt-6 text-sm text-slate-500 dark:text-slate-400">Cargando perfil…</p>
      } @else if (error) {
        <p class="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{{ error }}</p>
      } @else if (user) {
        <div class="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center gap-4">
            <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
              {{ user.name.trim().charAt(0).toUpperCase() }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-lg font-semibold text-slate-900 dark:text-slate-100">{{ user.name }}</p>
              <p class="truncate text-sm text-slate-500 dark:text-slate-400">{{ user.email }}</p>
              <span class="mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium"
                [class]="user.role === 'OWNER'
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'">
                {{ user.role === 'OWNER' ? 'DUEÑO' : 'VENDEDOR' }}
              </span>
            </div>
          </div>

          <dl class="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm dark:border-slate-800">
            <div class="flex flex-wrap justify-between gap-2">
              <dt class="text-slate-500 dark:text-slate-400">Correo electrónico</dt>
              <dd class="font-medium text-slate-900 dark:text-slate-100">{{ user.email }}</dd>
            </div>
            <div class="flex flex-wrap justify-between gap-2">
              <dt class="text-slate-500 dark:text-slate-400">Rol</dt>
              <dd class="font-medium text-slate-900 dark:text-slate-100">{{ user.role === 'OWNER' ? 'Dueño' : 'Vendedor' }}</dd>
            </div>
            @if (user.createdAt) {
              <div class="flex flex-wrap justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">Cuenta creada</dt>
                <dd class="font-medium text-slate-900 dark:text-slate-100">{{ formatDate(user.createdAt) }}</dd>
              </div>
            }
          </dl>
        </div>

        <form [formGroup]="form" (ngSubmit)="save()"
          class="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Editar nombre</h2>
          <div class="mt-4">
            <label for="name" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Nombre</label>
            <input id="name" type="text" formControlName="name" autocomplete="name"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">El nombre debe tener al menos 2 caracteres.</p>
            }
          </div>
          <div class="mt-4 flex flex-col gap-2 sm:flex-row">
            <button type="submit" [disabled]="form.invalid || saving"
              class="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 sm:w-auto">
              {{ saving ? 'Guardando…' : 'Guardar nombre' }}
            </button>
            <a routerLink="/profile/change-password"
              class="rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
              Cambiar contraseña
            </a>
          </div>
        </form>
      }
    </div>
  `,
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

  user: User | null = null;
  loading = true;
  saving = false;
  error = '';

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    this.auth
      .me()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (user) => {
          this.user = user;
          this.form.setValue({ name: user.name });
          this.cdr.markForCheck();
        },
        error: () => {
          this.error = 'No se pudo cargar el perfil. Verifica que el backend esté corriendo.';
          this.cdr.markForCheck();
        },
      });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.cdr.markForCheck();
    this.auth
      .updateProfile({ name: this.form.getRawValue().name.trim() })
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (user) => {
          this.saving = false;
          this.user = user;
          this.toast.success('Nombre actualizado');
          this.cdr.markForCheck();
        },
        error: (err: unknown) => {
          this.saving = false;
          if (err instanceof HttpErrorResponse && err.status === 400) {
            this.toast.error('El nombre debe tener al menos 2 caracteres.');
          } else {
            this.toast.error('No se pudo guardar el nombre. Inténtalo de nuevo.');
          }
          this.cdr.markForCheck();
        },
      });
  }

  formatDate(value: string): string {
    return formatDateTimeInLima(value);
  }
}
