import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DailyReport, TopProduct } from '../../shared/models/sale.model';

/** Forma antigua del contrato (pre-corrección C1), solo para normalización defensiva. */
interface LegacyTopProduct {
  productId?: string;
  name?: string;
  quantitySold?: number;
  quantity?: number;
  revenue?: number;
  total?: number;
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  /** `date` debe ser YYYY-MM-DD calculado en America/Lima. */
  daily(date: string): Observable<DailyReport> {
    const params = new HttpParams().set('date', date);
    return this.http.get<DailyReport>(`${this.apiUrl}/reports/daily`, { params }).pipe(
      map((report) => ({
        ...report,
        topProducts: (report.topProducts ?? []).map((raw) =>
          this.normalizeTopProduct(raw as unknown as LegacyTopProduct),
        ),
      })),
    );
  }

  /**
   * Normalización defensiva (C1): el contrato del backend es
   * { productId, name, quantitySold, revenue } y es el camino principal.
   * Si una respuesta trajera los campos antiguos { quantity, total },
   * se mapean a quantitySold / revenue en lugar de mostrar undefined.
   */
  private normalizeTopProduct(raw: LegacyTopProduct): TopProduct {
    return {
      productId: raw.productId,
      name: raw.name ?? '',
      quantitySold:
        typeof raw.quantitySold === 'number'
          ? raw.quantitySold
          : typeof raw.quantity === 'number'
            ? raw.quantity
            : 0,
      revenue:
        typeof raw.revenue === 'number'
          ? raw.revenue
          : typeof raw.total === 'number'
            ? raw.total
            : 0,
    };
  }
}
