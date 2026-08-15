import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ItemModalFacadeService {
  private modalOpenTimer: ReturnType<typeof setTimeout> | null = null;

  openItemModal(params: {
    itemId: number;
    itemExists: boolean;
    setPendingItemId: (value: number | null) => void;
    setIsLoading: (value: boolean) => void;
    setSelectedItemId: (value: number | null) => void;
    delayMs?: number;
  }): void {
    if (!params.itemExists) {
      return;
    }

    this.clearTimer();
    params.setPendingItemId(params.itemId);
    params.setIsLoading(true);
    params.setSelectedItemId(null);

    this.modalOpenTimer = setTimeout(() => {
      params.setSelectedItemId(params.itemId);
      params.setPendingItemId(null);
      params.setIsLoading(false);
      this.modalOpenTimer = null;
    }, params.delayMs ?? 90);
  }

  closeItemModal(params: {
    setSelectedItemId: (value: number | null) => void;
    setPendingItemId: (value: number | null) => void;
    setIsLoading: (value: boolean) => void;
  }): void {
    this.clearTimer();
    params.setSelectedItemId(null);
    params.setPendingItemId(null);
    params.setIsLoading(false);
  }

  onItemRemoved(params: {
    itemId: number;
    selectedItemId: number | null;
    pendingItemId: number | null;
    setSelectedItemId: (value: number | null) => void;
    setPendingItemId: (value: number | null) => void;
    setIsLoading: (value: boolean) => void;
  }): void {
    if (params.selectedItemId === params.itemId) {
      params.setSelectedItemId(null);
    }

    if (params.pendingItemId === params.itemId) {
      params.setPendingItemId(null);
      params.setIsLoading(false);
      this.clearTimer();
    }
  }

  dispose(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (!this.modalOpenTimer) {
      return;
    }
    clearTimeout(this.modalOpenTimer);
    this.modalOpenTimer = null;
  }
}
