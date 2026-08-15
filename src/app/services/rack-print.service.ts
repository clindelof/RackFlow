import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RackPrintService {
  printCurrentWindow(): { ok: true } | { ok: false; reason: 'window_unavailable' } {
    if (typeof window === 'undefined') {
      return { ok: false, reason: 'window_unavailable' };
    }
    window.print();
    return { ok: true };
  }
}
