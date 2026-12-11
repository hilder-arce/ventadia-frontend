import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { HeaderComponent } from './header.component';
import { ToastComponent } from '../shared/components/toast.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HeaderComponent, ToastComponent],
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
      <app-header (menuToggle)="toggleMenu()" />
      @if (menuOpen()) {
        <nav class="sticky top-14 z-40 border-b border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden dark:border-slate-800 dark:bg-slate-900">
          <div class="flex flex-col gap-1 text-sm">
            <a routerLink="/dashboard" (click)="closeMenu()" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Dashboard</a>
            <a routerLink="/products" (click)="closeMenu()" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Productos</a>
            <a routerLink="/sales/new" (click)="closeMenu()" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Punto de venta</a>
            <a routerLink="/reports" (click)="closeMenu()" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              class="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Reporte del día</a>
            @if (user()?.role === 'OWNER') {
              <a routerLink="/users/register" (click)="closeMenu()" routerLinkActive="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                class="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Registrar usuario</a>
            }
          </div>
        </nav>
      }
      <main class="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <router-outlet />
      </main>
      <app-toast />
    </div>
  `,
})
export class LayoutComponent {
  private auth = inject(AuthService);
  user = this.auth.currentUser;
  menuOpen = signal(false);

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
