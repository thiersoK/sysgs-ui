import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  severity: 'success' | 'error' | 'info' | 'warn';
  summary: string;
  detail: string;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private counter = 0;
  readonly toasts = signal<ToastMessage[]>([]);

  show(severity: 'success' | 'error' | 'info' | 'warn', summary: string, detail: string, duration = 4000) {
    const id = ++this.counter;
    const newToast: ToastMessage = { id, severity, summary, detail };

    // Ajout du toast
    this.toasts.update(current => [...current, newToast]);

    // Suppression automatique après le délai
    setTimeout(() => {
      this.remove(id);
    }, duration);
  }

  remove(id: number) {
    this.toasts.update(current => current.filter(t => t.id !== id));
  }
}