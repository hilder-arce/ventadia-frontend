import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Output,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';

/**
 * Header Enterprise Elite (reutilizable): logo, navegación, botón
 * sol/luna y menú de usuario desplegable con avatar.
 * El menú hamburguesa de móvil lo controla el layout (menuToggle);
 * el menú de usuario se cierra al hacer clic fuera o con Escape.
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="flex h-14 items-center gap-3">
          <a routerLink="/dashboard" class="shrink-0 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
            Venta<span class="text-indigo-600 dark:text-indigo-400">Día</span>
          </a>

          <nav class="hidden gap-1 text-sm md:flex">
            <a routerLink="/dashboard" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="whitespace-nowrap rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Dashboard</a>
            <a routerLink="/products" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="whitespace-nowrap rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Productos</a>
            <a routerLink="/sales/new" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="whitespace-nowrap rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Punto de venta</a>
            <a routerLink="/reports" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="whitespace-nowrap rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Reporte del día</a>
            @if (user()?.role === 'OWNER') {
              <a routerLink="/users/register" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                class="whitespace-nowrap rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Registrar usuario</a>
            }
          </nav>

          <div class="ml-auto flex items-center gap-2">
            <button type="button" (click)="theme.toggle()" [attr.aria-label]="theme.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              class="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <span class="text-lg leading-none">{{ theme.isDark() ? '☀️' : '🌙' }}</span>
            </button>

            <button type="button" (click)="toggleUserMenu($event)" [attr.aria-expanded]="userMenuOpen()"
              aria-label="Menú de usuario" aria-haspopup="true"
              class="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                {{ initial() }}
              </span>
              <span class="hidden min-w-0 text-left sm:block">
                <span class="block max-w-36 truncate text-sm font-medium text-slate-900 dark:text-slate-100">{{ user()?.name }}</span>
                <span class="block text-xs text-slate-500 dark:text-slate-400">{{ user()?.role === 'OWNER' ? 'Dueño' : 'Vendedor' }}</span>
              </span>
              <span class="hidden text-xs text-slate-400 sm:block">▾</span>
            </button>

            <button type="button" (click)="menuToggle.emit()" aria-label="Abrir menú"
              class="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              <span class="text-xl leading-none">☰</span>
            </button>
          </div>
        </div>
      </div>

      @if (userMenuOpen() && user()) {
        <div class="absolute right-4 top-16 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg sm:right-6 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40">
          <div class="flex items-center gap-3">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
              {{ initial() }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{{ user()!.name }}</p>
              <p class="truncate text-xs text-slate-500 dark:text-slate-400">{{ user()!.email }}</p>
              <span class="mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium"
                [class]="user()!.role === 'OWNER'
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'">
                {{ user()!.role === 'OWNER' ? 'DUEÑO' : 'VENDEDOR' }}
              </span>
            </div>
          </div>

          <div class="mt-4 flex flex-col gap-1 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
            <a routerLink="/profile" (click)="closeUserMenu()"
              class="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Mi perfil</a>
            <a routerLink="/profile/change-password" (click)="closeUserMenu()"
              class="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Cambiar contraseña</a>
            <button type="button" (click)="theme.toggle()"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-left text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
              <span>{{ theme.isDark() ? 'Modo claro' : 'Modo oscuro' }}</span>
              <span>{{ theme.isDark() ? '☀️' : '🌙' }}</span>
            </button>
            @if (!confirmLogout()) {
              <button type="button" (click)="confirmLogout.set(true)"
                class="rounded-lg px-3 py-2 text-left font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950">
                Cerrar sesión
              </button>
            } @else {
              <div class="rounded-lg bg-red-50 px-3 py-2 dark:bg-red-950">
                <p class="text-sm text-red-700 dark:text-red-300">¿Seguro que quieres cerrar sesión?</p>
                <div class="mt-2 flex gap-2">
                  <button type="button" (click)="logout()"
                    class="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700">Sí, salir</button>
                  <button type="button" (click)="confirmLogout.set(false)"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-white dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">No</button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </header>
  `,
})
export class HeaderComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);
  theme = inject(ThemeService);

  @Output() menuToggle = new EventEmitter<void>();

  user = this.auth.currentUser;
  userMenuOpen = signal(false);
  confirmLogout = signal(false);

  initial(): string {
    const name = this.user()?.name?.trim() ?? '';
    return name ? name.charAt(0).toUpperCase() : '?';
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.confirmLogout.set(false);
    this.userMenuOpen.update((v) => !v);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
    this.confirmLogout.set(false);
  }

  logout(): void {
    this.closeUserMenu();
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.userMenuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.closeUserMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeUserMenu();
  }
}
