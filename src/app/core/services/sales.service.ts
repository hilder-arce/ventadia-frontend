import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateSaleRequest, Sale } from '../../shared/models/sale.model';

type RawSale = Sale & { _id?: string };

function normalize(s: RawSale): Sale {
  return { ...s, id: s.id ?? s._id ?? '' };
}

function toList(body: unknown): Sale[] {
  if (Array.isArray(body)) return body.map(normalize);
  const obj = body as { data?: unknown; sales?: unknown; items?: unknown } | null;
  const list = obj?.data ?? obj?.sales ?? obj?.items;
  if (Array.isArray(list)) return list.map(normalize);
  return [];
}

@Injectable({ providedIn: 'root' })
export class SalesService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  create(payload: CreateSaleRequest): Observable<Sale> {
    return this.http
      .post<RawSale>(`${this.apiUrl}/sales`, payload)
      .pipe(map(normalize));
  }

  listByDate(date: string): Observable<Sale[]> {
    const params = new HttpParams().set('date', date);
    return this.http
      .get<unknown>(`${this.apiUrl}/sales`, { params })
      .pipe(map(toList));
  }

  getById(id: string): Observable<Sale> {
    return this.http
      .get<RawSale>(`${this.apiUrl}/sales/${id}`)
      .pipe(map(normalize));
  }
}
