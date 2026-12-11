import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ReportsService } from '../../core/services/reports.service';
import { DailyReport } from '../../shared/models/sale.model';
import { formatDateTimeInLima, formatMoney, todayInLima } from '../../shared/utils/date-lima';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">Dashboard</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400">Ventas de hoy · {{ date }} (America/Lima)</p>
      </div>
      <a routerLink="/sales/new"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
        + Nueva venta
      </a>
    </div>

    @if (loading === true) {
      <p class="mt-6 text-sm text-slate-500 dark:text-slate-400">Cargando ventas de hoy…</p>
    } @else if (error) {
      <p class="mt-6 rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
    } @else if (report) {
      <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm border border-slate-200 dark:border-slate-800">
          <p class="text-sm text-slate-500 dark:text-slate-400">Total vendido hoy</p>
          <p class="mt-1 break-words text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{{ money(report.totalSold) }}</p>
        </div>
        <div class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm border border-slate-200 dark:border-slate-800">
          <p class="text-sm text-slate-500 dark:text-slate-400">N.º de ventas hoy</p>
          <p class="mt-1 break-words text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{{ report.salesCount }}</p>
        </div>
        <div class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm border border-slate-200 dark:border-slate-800">
          <p class="text-sm text-slate-500 dark:text-slate-400">Producto más vendido</p>
          <p class="mt-1 break-words text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
            {{ report.topProducts[0]?.name ?? 'Sin ventas aún' }}
          </p>
          @if (report.topProducts[0]) {
            <p class="text-sm text-slate-500 dark:text-slate-400">{{ report.topProducts[0].quantitySold }} unidades · {{ money(report.topProducts[0].revenue) }}</p>
          }
        </div>
      </div>

      <div class="mt-6 overflow-x-auto rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800">
        <h2 class="border-b border-slate-200 dark:border-slate-800 px-4 py-4 text-base font-semibold sm:px-5">Ventas del día</h2>
        @if (report.sales.length === 0) {
          <p class="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400 sm:px-5">
            Aún no hay ventas hoy. Ve al punto de venta para registrar la primera.
          </p>
        } @else {
          <ul class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (sale of report.sales; track sale.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
                <div class="min-w-0 flex-1">
                  <p class="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                    {{ sale.items.length }} producto(s) · {{ sale.items[0]?.name }}{{ sale.items.length > 1 ? ' y más' : '' }}
                  </p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">{{ formatDate(sale.soldAt) }}</p>
                </div>
                <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ money(sale.total) }}</p>
              </li>
            }
          </ul>
        }
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  private reports = inject(ReportsService);
  private cdr = inject(ChangeDetectorRef);

  date = todayInLima();
  report: DailyReport | null = null;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    this.reports
      .daily(this.date)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (report) => {
          this.report = report;
          this.cdr.markForCheck();
        },
        error: () => {
          this.error =
            'No se pudo cargar el reporte de hoy. Verifica que el backend esté corriendo.';
          this.cdr.markForCheck();
        },
      });
  }

  money(value: number): string {
    return formatMoney(value);
  }

  formatDate(value: string): string {
    return formatDateTimeInLima(value);
  }
}
