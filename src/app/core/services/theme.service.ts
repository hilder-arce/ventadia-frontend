import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'ventadia-theme';

/**
 * Tema claro/oscuro (Enterprise Elite).
 * - Por defecto "light" si no hay nada guardado.
 * - Persiste en localStorage y aplica/quita la clase "dark" en <html>.
 * - Se inicializa al arrancar la app con APP_INITIALIZER (app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>('light');

  init(): void {
    const stored = localStorage.getItem(THEME_KEY);
    const theme: Theme = stored === 'dark' ? 'dark' : 'light';
    this.apply(theme);
  }

  toggle(): void {
    this.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    localStorage.setItem(THEME_KEY, theme);
    this.apply(theme);
  }

  isDark(): boolean {
    return this.theme() === 'dark';
  }

  private apply(theme: Theme): void {
    this.theme.set(theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}
