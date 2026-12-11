import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { ProductsService } from '../../core/services/products.service';
import { SalesService } from '../../core/services/sales.service';
import { Product } from '../../shared/models/product.model';
import { Sale } from '../../shared/models/sale.model';
import { formatMoney } from '../../shared/utils/date-lima';

interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">Punto de venta</h1>
    <p class="text-sm text-slate-500 dark:text-slate-400">Busca productos, arma la venta y confirma. El stock se descuenta al confirmar.</p>

    @if (success) {
      <p class="mt-4 rounded-lg bg-green-50 dark:bg-emerald-950 px-3 py-2 text-sm text-green-800 dark:text-emerald-300">{{ success }}</p>
    }
    @if (error) {
      <p class="mt-4 rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
    }

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section class="min-w-0 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm border border-slate-200 dark:border-slate-800 sm:p-5">
        <h2 class="text-base font-semibold">Productos</h2>
        <input [(ngModel)]="search" (ngModelChange)="onSearch()" placeholder="Buscar por nombre…"
          class="mt-3 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" />
        @if (loading === true) {
          <p class="mt-4 text-sm text-slate-500 dark:text-slate-400">Cargando...</p>
        } @else if (search.trim() === '') {
          <p class="mt-4 text-sm text-slate-500 dark:text-slate-400">Escribe el nombre de un producto para buscarlo.</p>
        } @else if (products.length === 0) {
          <p class="mt-4 text-sm text-slate-500 dark:text-slate-400">Sin productos</p>
        } @else {
          <ul class="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            @for (p of products; track p.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 py-3">
                <div class="min-w-0 flex-1">
                  <p class="break-words text-sm font-medium text-slate-900 dark:text-slate-100">{{ p.name }}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">{{ money(p.price) }} · Stock: {{ p.stock }}</p>
                </div>
                <button type="button" (click)="addToCart(p)" [disabled]="p.stock === 0"
                  class="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40">
                  {{ p.stock === 0 ? 'Sin stock' : 'Agregar' }}
                </button>
              </li>
            }
          </ul>
        }
      </section>

      <section class="min-w-0 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm border border-slate-200 dark:border-slate-800 sm:p-5">
        <h2 class="text-base font-semibold">Venta actual</h2>
        @if (cart.length === 0) {
          <p class="mt-4 text-sm text-slate-500 dark:text-slate-400">El carrito está vacío. Agrega productos de la lista.</p>
        } @else {
          <ul class="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            @for (item of cart; track item.product.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 py-3">
                <div class="min-w-0 flex-1">
                  <p class="break-words text-sm font-medium text-slate-900 dark:text-slate-100">{{ item.product.name }}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">{{ money(item.product.price) }} c/u</p>
                </div>
                <div class="flex items-center gap-2">
                  <button type="button" (click)="changeQty(item, -1)" aria-label="Quitar uno"
                    class="h-7 w-7 rounded-lg border border-slate-300 dark:border-slate-600 text-sm">−</button>
                  <span class="w-6 text-center text-sm font-medium">{{ item.quantity }}</span>
                  <button type="button" (click)="changeQty(item, 1)" [disabled]="item.quantity >= item.product.stock" aria-label="Agregar uno"
                    class="h-7 w-7 rounded-lg border border-slate-300 dark:border-slate-600 text-sm disabled:opacity-40">+</button>
                  <button type="button" (click)="removeItem(item)" class="ml-1 text-xs text-red-600 dark:text-red-400 hover:underline">Quitar</button>
                </div>
                <p class="w-full text-left text-sm font-semibold sm:w-20 sm:text-right">{{ money(item.product.price * item.quantity) }}</p>
              </li>
            }
          </ul>
        }
        <div class="mt-4 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
          <span class="text-sm font-medium text-slate-600 dark:text-slate-300">Total</span>
          <span class="break-words text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">{{ money(total) }}</span>
        </div>
        <button type="button" (click)="confirmSale()" [disabled]="cart.length === 0 || confirming"
          class="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
          {{ confirming ? 'Confirmando…' : 'Confirmar venta' }}
        </button>
      </section>
    </div>
  `,
})
export class PosComponent implements OnInit {
  private productsService = inject(ProductsService);
  private salesService = inject(SalesService);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);
  private searchSubject = new Subject<string>();

  products: Product[] = [];
  search = '';
  cart: CartItem[] = [];
  loading = false;
  confirming = false;
  error = '';
  success = '';

  ngOnInit(): void {
    // Al entrar NO se carga nada ni se muestra "Cargando...".
    // Solo cuando el usuario empieza a escribir se busca, con
    // debounce de 300 ms, y se muestra solo lo filtrado.
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        if (term.trim() === '') {
          this.products = [];
          this.loading = false;
          this.cdr.markForCheck();
          return;
        }
        this.loadProducts();
      });
  }

  onSearch(): void {
    this.searchSubject.next(this.search);
  }

  loadProducts(): void {
    if (this.search.trim() === '') {
      this.products = [];
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();
    this.productsService
      .list(this.search)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res: unknown) => {
          const list = Array.isArray(res)
            ? res
            : ((res as { data?: unknown; items?: unknown } | null)?.data ??
              (res as { data?: unknown; items?: unknown } | null)?.items ??
              []);
          this.products = (Array.isArray(list) ? list : []).filter(
            (p) => p.isActive,
          );
          this.cdr.markForCheck();
        },
        error: () => {
          this.products = [];
          this.error = 'No se pudo cargar los productos.';
          this.cdr.markForCheck();
        },
      });
  }

  addToCart(product: Product): void {
    this.error = '';
    this.success = '';
    const existing = this.cart.find((i) => i.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        this.error = `No hay más stock de "${product.name}". Stock disponible: ${product.stock}.`;
        return;
      }
      existing.quantity++;
    } else {
      if (product.stock <= 0) {
        this.error = `No hay stock de "${product.name}".`;
        return;
      }
      this.cart.push({ product, quantity: 1 });
    }
  }

  changeQty(item: CartItem, delta: number): void {
    const next = item.quantity + delta;
    if (next <= 0) {
      this.removeItem(item);
      return;
    }
    if (next > item.product.stock) {
      this.error = `No hay más stock de "${item.product.name}". Stock disponible: ${item.product.stock}.`;
      return;
    }
    item.quantity = next;
  }

  removeItem(item: CartItem): void {
    this.cart = this.cart.filter((i) => i.product.id !== item.product.id);
  }

  get total(): number {
    return this.cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  }

  confirmSale(): void {
    if (this.cart.length === 0) return;
    this.confirming = true;
    this.error = '';
    this.success = '';
    this.cdr.markForCheck();
    const payload = {
      items: this.cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    };
    this.salesService
      .create(payload)
      .pipe(
        finalize(() => {
          this.confirming = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
      next: (sale: Sale) => {
        this.confirming = false;
        this.success = `Venta confirmada por ${formatMoney(sale.total)}. ¡Gracias!`;
        this.cart = [];
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.confirming = false;
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.error =
            'No hay stock suficiente para uno o más productos. Revisa las cantidades y vuelve a intentarlo.';
        } else if (err instanceof HttpErrorResponse && err.status === 400) {
          this.error = 'La venta no es válida. Revisa las cantidades e inténtalo de nuevo.';
        } else {
          this.error = 'No se pudo confirmar la venta. Inténtalo de nuevo.';
        }
        this.cdr.markForCheck();
      },
    });
  }

  money(value: number): string {
    return formatMoney(value);
  }
}
