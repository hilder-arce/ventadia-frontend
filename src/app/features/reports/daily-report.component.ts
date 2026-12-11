import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ReportsService } from '../../core/services/reports.service';
import { DailyReport } from '../../shared/models/sale.model';
import { formatDateTimeInLima, formatMoney, todayInLima } from '../../shared/utils/date-lima';

@Component({
  selector: 'app-daily-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">Reporte del día</h1>
    <p class="text-sm text-slate-500 dark:text-slate-400">Fecha en America/Lima. El backend filtra de 00:00 a 23:59:59 de ese día (en UTC).</p>

    <div class="mt-4 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div>
        <label for="date" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Fecha</label>
        <input id="date" type="date" [(ngModel)]="date" (ngModelChange)="load()"
          class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm sm:w-auto" />
      </div>
      <button type="button" (click)="goToday()" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 sm:w-auto dark:text-slate-200 dark:hover:bg-slate-800">Hoy</button>
    </div>

    @if (loading === true) {
      <p class="mt-6 text-sm text-slate-500 dark:text-slate-400">Cargando reporte…</p>
    } @else if (error) {
      <p class="mt-6 rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
    } @else if (report) {
      <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm border border-slate-200 dark:border-slate-800 sm:p-5">
          <p class="text-sm text-slate-500 dark:text-slate-400">Total vendido el {{ report.date }}</p>
          <p class="mt-1 break-words text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{{ money(report.totalSold) }}</p>
        </div>
        <div class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm border border-slate-200 dark:border-slate-800">
          <p class="text-sm text-slate-500 dark:text-slate-400">Cantidad de ventas</p>
          <p class="mt-1 break-words text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">{{ report.salesCount }}</p>
        </div>
      </div>

      <div class="mt-6 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800">
        <h2 class="border-b border-slate-200 dark:border-slate-800 px-5 py-4 text-base font-semibold">Productos más vendidos</h2>
        @if (report.topProducts.length === 0) {
          <p class="px-5 py-6 text-sm text-slate-500 dark:text-slate-400">Sin ventas en esta fecha.</p>
        } @else {
          <ul class="divide-y divide-slate-100 dark:divide-slate-800">
            @for (t of report.topProducts; track t.name) {
              <li class="flex justify-between px-5 py-3 text-sm">
                <span class="font-medium text-slate-900 dark:text-slate-100">{{ t.name }} <span class="text-slate-500 dark:text-slate-400">× {{ t.quantitySold }}</span></span>
                <span class="font-semibold">{{ money(t.revenue) }}</span>
              </li>
            }
          </ul>
        }
      </div>

      <div class="mt-6 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800">
        <h2 class="border-b border-slate-200 dark:border-slate-800 px-5 py-4 text-base font-semibold">Ventas de ese día</h2>
        @if (report.sales.length === 0) {
          <p class="px-5 py-6 text-sm text-slate-500 dark:text-slate-400">No hay ventas registradas en esta fecha.</p>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full min-w-[560px] text-left text-sm">
              <thead class="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th class="px-5 py-3 font-medium">Hora (Lima)</th>
                  <th class="px-5 py-3 font-medium">Productos</th>
                  <th class="px-5 py-3 font-medium">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (sale of report.sales; track sale.id) {
                  <tr>
                    <td class="px-5 py-3">{{ formatDate(sale.soldAt) }}</td>
                    <td class="px-5 py-3">{{ sale.items.map(itemName).join(', ') }}</td>
                    <td class="px-5 py-3 font-semibold">{{ money(sale.total) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    }
  `,
})
export class DailyReportComponent implements OnInit {
  private reports = inject(ReportsService);
  private cdr = inject(ChangeDetectorRef);

  date = todayInLima();
  report: DailyReport | null = null;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  goToday(): void {
    this.date = todayInLima();
    this.load();
  }

  load(): void {
    if (!this.date) return;
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    // `date` es YYYY-MM-DD calculado en America/Lima (todayInLima
    // o el valor del <input type="date">, que ya es YYYY-MM-DD).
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
            'No se pudo cargar el reporte. Verifica que el backend esté corriendo.';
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

  itemName(item: { name: string; quantity: number }): string {
    return `${item.name} × ${item.quantity}`;
  }
}
