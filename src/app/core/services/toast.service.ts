import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error';

export interface Toast {
  kind: ToastKind;
  message: string;
}

/**
 * Toasts simples (éxito verde / error rojo) que se ocultan solos
 * a los 4 segundos. El componente ToastComponent los muestra.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toast = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  success(message: string): void {
    this.show({ kind: 'success', message });
  }

  error(message: string): void {
    this.show({ kind: 'error', message });
  }

  dismiss(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.toast.set(null);
  }

  private show(t: Toast): void {
    if (this.timer) clearTimeout(this.timer);
    this.toast.set(t);
    this.timer = setTimeout(() => this.toast.set(null), 4000);
  }
}
