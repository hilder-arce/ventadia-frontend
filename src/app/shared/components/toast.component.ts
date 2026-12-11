import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    @if (toast()) {
      <div class="fixed bottom-4 right-4 z-[100] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg"
        [class]="toast()!.kind === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
          : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200'"
        role="status">
        <span aria-hidden="true">{{ toast()!.kind === 'success' ? '✓' : '!' }}</span>
        <span class="min-w-0 flex-1 break-words">{{ toast()!.message }}</span>
        <button type="button" (click)="dismiss()" aria-label="Cerrar aviso"
          class="shrink-0 rounded-md px-1 text-base leading-none opacity-70 hover:opacity-100">✕</button>
      </div>
    }
  `,
})
export class ToastComponent {
  private toasts = inject(ToastService);
  toast = this.toasts.toast;

  dismiss(): void {
    this.toasts.dismiss();
  }
}
