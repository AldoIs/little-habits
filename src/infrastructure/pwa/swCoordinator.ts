import { Workbox } from 'workbox-window';

export interface SwCoordinator {
  register(): Promise<void>;
  checkForWaitingUpdate(): Promise<boolean>;
  activateWaitingUpdate(): Promise<boolean>;
  onUpdateReady(callback: () => void): () => void;
}

export class WorkboxSwCoordinator implements SwCoordinator {
  private wb: Workbox | null = null;
  private listeners = new Set<() => void>();
  private hasWaiting = false;

  async register(): Promise<void> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    if (import.meta.env.DEV) {
      return;
    }

    this.wb = new Workbox('./sw.js');

    this.wb.addEventListener('waiting', () => {
      this.hasWaiting = true;
      for (const cb of this.listeners) cb();
    });

    this.wb.addEventListener('controlling', () => {
      window.location.reload();
    });

    await this.wb.register();
  }

  async checkForWaitingUpdate(): Promise<boolean> {
    if (!this.wb) return this.hasWaiting;
    await this.wb.update();
    return this.hasWaiting;
  }

  async activateWaitingUpdate(): Promise<boolean> {
    if (!this.wb) return false;
    this.wb.messageSkipWaiting();
    return true;
  }

  onUpdateReady(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}
