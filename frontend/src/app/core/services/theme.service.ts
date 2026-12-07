import { Injectable, effect, signal } from '@angular/core';

const THEME_KEY = 'medremind_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly darkSignal = signal<boolean>(this.readInitialTheme());
  readonly isDark = this.darkSignal.asReadonly();

  constructor() {
    effect(() => {
      const dark = this.darkSignal();
      document.documentElement.classList.toggle('dark-theme', dark);
      document.body.style.colorScheme = dark ? 'dark' : 'light';
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    });
  }

  toggle(): void {
    this.darkSignal.update((v) => !v);
  }

  setDark(dark: boolean): void {
    this.darkSignal.set(dark);
  }

  private readInitialTheme(): boolean {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }
}
