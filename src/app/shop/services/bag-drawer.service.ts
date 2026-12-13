import { Injectable, signal } from '@angular/core';

/** Singleton that controls the bag-drawer open/close state. */
@Injectable({ providedIn: 'root' })
export class BagDrawerService {
  readonly isOpen = signal(false);

  open(): void  { this.isOpen.set(true); }
  close(): void { this.isOpen.set(false); }
  toggle(): void { this.isOpen.update(v => !v); }
}
