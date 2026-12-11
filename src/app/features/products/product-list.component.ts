import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ProductsService } from '../../core/services/products.service';
import { Product } from '../../shared/models/product.model';
import { formatMoney } from '../../shared/utils/date-lima';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <h1 class="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">Productos</h1>
    <p class="text-sm text-slate-500 dark:text-slate-400">Registra, busca y controla el precio y el stock.</p>

    @if (isOwner) {
      <form [formGroup]="form" (ngSubmit)="save()"
        class="mt-6 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm border border-slate-200 dark:border-slate-800 sm:p-5">
        <h2 class="text-base font-semibold">{{ editing?.id ? 'Editar producto' : 'Nuevo producto' }}</h2>
        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200" for="name">Nombre</label>
            <input id="name" formControlName="name" class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" placeholder="Ej. Pan integral" />
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200" for="price">Precio (S/)</label>
            <input id="price" type="number" step="0.01" min="0.01" formControlName="price" class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" />
            @if (form.controls.price.touched && form.controls.price.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">El precio debe ser mayor a 0.</p>
            }
          </div>
          <div>
            <label class="block text-sm font-medium text-slate-700 dark:text-slate-200" for="stock">Stock</label>
            <input id="stock" type="number" min="0" step="1" formControlName="stock" class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" />
            @if (form.controls.stock.touched && form.controls.stock.invalid) {
              <p class="mt-1 text-xs text-red-600 dark:text-red-400">El stock no puede ser negativo.</p>
            }
          </div>
        </div>
        <div class="mt-3">
          <label class="block text-sm font-medium text-slate-700 dark:text-slate-200" for="description">Descripción (opcional)</label>
          <input id="description" formControlName="description" class="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" placeholder="Detalle del producto" />
        </div>
        <div class="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="submit" [disabled]="form.invalid || saving"
            class="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 sm:w-auto">
            {{ editing ? 'Guardar cambios' : 'Crear producto' }}
          </button>
          @if (editing) {
            <button type="button" (click)="cancelEdit()" class="w-full rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm sm:w-auto">Cancelar</button>
          }
        </div>
      </form>
    } @else {
      <p class="mt-6 rounded-lg bg-amber-50 dark:bg-amber-950 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
        Tu rol es Vendedor: puedes ver y buscar productos, pero solo el Dueño puede crearlos, editarlos o desactivarlos.
      </p>
    }

    @if (error) {
      <p class="mt-4 rounded-lg bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
    }

    <div class="mt-6 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-800">
      <div class="flex flex-wrap gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
        <input [(ngModel)]="search" (ngModelChange)="onSearch()" placeholder="Buscar por nombre…"
          class="w-full max-w-sm rounded-lg border border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 text-sm" />
      </div>
      @if (loading === true) {
        <p class="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Cargando...</p>
      } @else if (products.length === 0) {
        <p class="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Sin productos. {{ isOwner ? 'Crea el primero con el formulario de arriba.' : '' }}</p>
      } @else {
        <div class="overflow-x-auto">
          <table class="w-full min-w-[640px] text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th class="px-5 py-3 font-medium">Nombre</th>
                <th class="px-5 py-3 font-medium">Precio</th>
                <th class="px-5 py-3 font-medium">Stock</th>
                <th class="px-5 py-3 font-medium">Estado</th>
                @if (isOwner) { <th class="px-5 py-3 font-medium">Acciones</th> }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              @for (p of products; track p.id) {
                <tr>
                  <td class="max-w-[180px] break-words px-4 py-3 font-medium text-slate-900 dark:text-slate-100 sm:px-5">{{ p.name }}</td>
                  <td class="px-5 py-3">{{ money(p.price) }}</td>
                  <td class="px-5 py-3">
                  <span [ngClass]="{ 'text-red-600 dark:text-red-400': p.stock === 0 }">{{ p.stock }}</span>
                  </td>
                  <td class="px-5 py-3">
                    <span class="rounded-full px-2 py-0.5 text-xs font-medium"
                      [ngClass]="p.isActive
                        ? 'bg-green-100 text-green-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'">
                      {{ p.isActive ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  @if (isOwner) {
                    <td class="px-5 py-3">
                      <div class="flex gap-2">
                        <button type="button" (click)="startEdit(p)" class="rounded-lg border border-slate-300 dark:border-slate-600 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800">Editar</button>
                        @if (p.isActive) {
                          <button type="button" (click)="deactivate(p)" class="rounded-lg border border-red-200 dark:border-red-800 px-2.5 py-1 text-xs text-red-700 dark:text-red-300 hover:bg-red-50 dark:bg-red-950">Desactivar</button>
                        }
                      </div>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class ProductListComponent implements OnInit {
  private productsService = inject(ProductsService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);
  private searchSubject = new Subject<string>();

  isOwner = this.auth.isOwner();
  products: Product[] = [];
  search = '';
  loading = true;
  saving = false;
  error = '';
  editing: Product | null = null;

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    // Búsqueda mientras escribes: espera 300 ms tras la última tecla
    // y solo vuelve a pedir si el texto cambió. La lista inicial se
    // carga una sola vez aquí abajo, sin esperar a escribir nada.
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.load());
    this.load();
  }

  onSearch(): void {
    this.searchSubject.next(this.search);
  }

  load(): void {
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
          this.products = Array.isArray(list) ? list : [];
          this.cdr.markForCheck();
        },
        error: () => {
          this.products = [];
          this.error = 'No se pudo cargar los productos.';
          this.cdr.markForCheck();
        },
      });
  }

  save(): void {
    if (this.form.invalid || !this.isOwner) return;
    const raw = this.form.getRawValue();
    this.saving = true;
    this.error = '';
    const payload = {
      name: raw.name.trim(),
      description: raw.description.trim() || undefined,
      price: Number(raw.price),
      stock: Math.floor(Number(raw.stock)),
    };
    const req$ = this.editing
      ? this.productsService.update(this.editing.id, payload)
      : this.productsService.create(payload);
    req$
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
      next: () => {
        this.saving = false;
        this.cancelEdit();
        this.load();
      },
      error: () => {
        this.saving = false;
        this.error = 'No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.';
        this.cdr.markForCheck();
      },
    });
  }

  startEdit(p: Product): void {
    this.editing = p;
    this.form.setValue({
      name: p.name,
      description: p.description ?? '',
      price: p.price,
      stock: p.stock,
    });
  }

  cancelEdit(): void {
    this.editing = null;
    this.form.reset({ name: '', description: '', price: 0, stock: 0 });
  }

  deactivate(p: Product): void {
    if (!confirm(`¿Desactivar "${p.name}"? Ya no aparecerá en el punto de venta, pero se conserva su historial.`)) return;
    this.productsService.deactivate(p.id).subscribe({
      next: () => this.load(),
      error: () => {
        this.error = 'No se pudo desactivar el producto.';
        this.cdr.markForCheck();
      },
    });
  }

  money(value: number): string {
    return formatMoney(value);
  }
}
