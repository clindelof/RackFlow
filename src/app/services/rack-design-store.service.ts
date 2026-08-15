import { Injectable, computed, signal } from '@angular/core';
import { PlacedItem } from '../models/design.models';
import { ExternalEndpoint } from '../models/endpoint.models';
import { RackOption, TemplateCategory } from '../models/rack-template.models';

export interface DesignState {
  selectedRackUnits: RackOption['units'];
  selectedUnit: number;
  selectedTemplateId: string | null;
  pendingComponentName: string;
  pendingComponentDescription: string;
  collapsedCategories: Record<TemplateCategory, boolean>;
  collapsedItemForms: Record<number, boolean>;
  placedItems: PlacedItem[];
  externalEndpoints: ExternalEndpoint[];
  nextPlacedItemId: number;
  nextExternalEndpointId: number;
  cameraListCollapsed: boolean;
  wirelessApListCollapsed: boolean;
  ethernetListCollapsed: boolean;
  selectedModalItemId: number | null;
  modalPendingItemId: number | null;
  movingItemId: number | null;
  draggedItemId: number | null;
  draggedTemplateId: string | null;
  dragOverUnit: number | null;
}

const INITIAL_DESIGN_STATE: DesignState = {
  selectedRackUnits: 24,
  selectedUnit: 24,
  selectedTemplateId: null,
  pendingComponentName: '',
  pendingComponentDescription: '',
  collapsedCategories: {
    switch: false,
    'patch-panel': false,
    firewall: false,
    ups: false,
    server: false
  },
  collapsedItemForms: {},
  placedItems: [],
  externalEndpoints: [],
  nextPlacedItemId: 1,
  nextExternalEndpointId: 1,
  cameraListCollapsed: true,
  wirelessApListCollapsed: true,
  ethernetListCollapsed: true,
  selectedModalItemId: null,
  modalPendingItemId: null,
  movingItemId: null,
  draggedItemId: null,
  draggedTemplateId: null,
  dragOverUnit: null
};

@Injectable({ providedIn: 'root' })
export class RackDesignStoreService {
  private readonly _state = signal<DesignState>(INITIAL_DESIGN_STATE);

  readonly placedItemsByRackPosition = computed<PlacedItem[]>(() =>
    [...this._state().placedItems].sort((a, b) => b.startUnit - a.startUnit)
  );

  readonly selectedModalItem = computed<PlacedItem | null>(() => {
    const state = this._state();
    if (state.selectedModalItemId === null) {
      return null;
    }
    return state.placedItems.find((item) => item.id === state.selectedModalItemId) ?? null;
  });

  readonly modalPendingItem = computed<PlacedItem | null>(() => {
    const state = this._state();
    if (state.modalPendingItemId === null) {
      return null;
    }
    return state.placedItems.find((item) => item.id === state.modalPendingItemId) ?? null;
  });

  readonly rackUnitNumbers = computed<number[]>(() => {
    const rackUnits = this._state().selectedRackUnits;
    return Array.from({ length: rackUnits }, (_value, index) => rackUnits - index);
  });

  get state(): DesignState {
    return this._state();
  }

  setState(next: DesignState): void {
    this._state.set(next);
  }

  patchState(patch: Partial<DesignState>): void {
    this._state.update((current) => ({ ...current, ...patch }));
  }

  get selectedRackUnits(): RackOption['units'] {
    return this._state().selectedRackUnits;
  }
  set selectedRackUnits(value: RackOption['units']) {
    this.patchState({ selectedRackUnits: value });
  }

  get selectedUnit(): number {
    return this._state().selectedUnit;
  }
  set selectedUnit(value: number) {
    this.patchState({ selectedUnit: value });
  }

  get selectedTemplateId(): string | null {
    return this._state().selectedTemplateId;
  }
  set selectedTemplateId(value: string | null) {
    this.patchState({ selectedTemplateId: value });
  }

  get pendingComponentName(): string {
    return this._state().pendingComponentName;
  }
  set pendingComponentName(value: string) {
    this.patchState({ pendingComponentName: value });
  }

  get pendingComponentDescription(): string {
    return this._state().pendingComponentDescription;
  }
  set pendingComponentDescription(value: string) {
    this.patchState({ pendingComponentDescription: value });
  }

  get collapsedCategories(): Record<TemplateCategory, boolean> {
    return this._state().collapsedCategories;
  }
  set collapsedCategories(value: Record<TemplateCategory, boolean>) {
    this.patchState({ collapsedCategories: value });
  }

  get collapsedItemForms(): Record<number, boolean> {
    return this._state().collapsedItemForms;
  }
  set collapsedItemForms(value: Record<number, boolean>) {
    this.patchState({ collapsedItemForms: value });
  }

  get placedItems(): PlacedItem[] {
    return this._state().placedItems;
  }
  set placedItems(value: PlacedItem[]) {
    this.patchState({ placedItems: value });
  }

  get externalEndpoints(): ExternalEndpoint[] {
    return this._state().externalEndpoints;
  }
  set externalEndpoints(value: ExternalEndpoint[]) {
    this.patchState({ externalEndpoints: value });
  }

  get nextPlacedItemId(): number {
    return this._state().nextPlacedItemId;
  }
  set nextPlacedItemId(value: number) {
    this.patchState({ nextPlacedItemId: value });
  }

  get nextExternalEndpointId(): number {
    return this._state().nextExternalEndpointId;
  }
  set nextExternalEndpointId(value: number) {
    this.patchState({ nextExternalEndpointId: value });
  }

  get cameraListCollapsed(): boolean {
    return this._state().cameraListCollapsed;
  }
  set cameraListCollapsed(value: boolean) {
    this.patchState({ cameraListCollapsed: value });
  }

  get wirelessApListCollapsed(): boolean {
    return this._state().wirelessApListCollapsed;
  }
  set wirelessApListCollapsed(value: boolean) {
    this.patchState({ wirelessApListCollapsed: value });
  }

  get ethernetListCollapsed(): boolean {
    return this._state().ethernetListCollapsed;
  }
  set ethernetListCollapsed(value: boolean) {
    this.patchState({ ethernetListCollapsed: value });
  }

  get selectedModalItemId(): number | null {
    return this._state().selectedModalItemId;
  }
  set selectedModalItemId(value: number | null) {
    this.patchState({ selectedModalItemId: value });
  }

  get modalPendingItemId(): number | null {
    return this._state().modalPendingItemId;
  }
  set modalPendingItemId(value: number | null) {
    this.patchState({ modalPendingItemId: value });
  }

  get movingItemId(): number | null {
    return this._state().movingItemId;
  }
  set movingItemId(value: number | null) {
    this.patchState({ movingItemId: value });
  }

  get draggedItemId(): number | null {
    return this._state().draggedItemId;
  }
  set draggedItemId(value: number | null) {
    this.patchState({ draggedItemId: value });
  }

  get draggedTemplateId(): string | null {
    return this._state().draggedTemplateId;
  }
  set draggedTemplateId(value: string | null) {
    this.patchState({ draggedTemplateId: value });
  }

  get dragOverUnit(): number | null {
    return this._state().dragOverUnit;
  }
  set dragOverUnit(value: number | null) {
    this.patchState({ dragOverUnit: value });
  }
}
