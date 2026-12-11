import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '../../shared/models/product.model';

type RawProduct = Product & { _id?: string };

function normalize(p: RawProduct): Product {
  return { ...p, id: p.id ?? p._id ?? '' };
}

function toList(body: unknown): Product[] {
  if (Array.isArray(body)) return body.map(normalize);
  const obj = body as { data?: unknown; items?: unknown; products?: unknown } | null;
  const list = obj?.data ?? obj?.items ?? obj?.products;
  if (Array.isArray(list)) return list.map(normalize);
  return [];
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  list(search = '', page = 1, limit = 100): Observable<Product[]> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http
      .get<unknown>(`${this.apiUrl}/products`, { params })
      .pipe(map(toList));
  }

  getById(id: string): Observable<Product> {
    return this.http
      .get<RawProduct>(`${this.apiUrl}/products/${id}`)
      .pipe(map(normalize));
  }

  create(payload: CreateProductRequest): Observable<Product> {
    return this.http
      .post<RawProduct>(`${this.apiUrl}/products`, payload)
      .pipe(map(normalize));
  }

  update(id: string, payload: UpdateProductRequest): Observable<Product> {
    return this.http
      .patch<RawProduct>(`${this.apiUrl}/products/${id}`, payload)
      .pipe(map(normalize));
  }

  deactivate(id: string): Observable<Product> {
    return this.http
      .patch<RawProduct>(`${this.apiUrl}/products/${id}/deactivate`, {})
      .pipe(map(normalize));
  }
}
