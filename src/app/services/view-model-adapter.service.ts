import { Injectable } from '@angular/core';
import { LinkableEndpoint, PlacedItem, PortSide, SwitchRole } from '../models/design.models';
import { CameraBulkConnectionOption } from '../models/endpoint.models';
import { NetworkMapData } from '../models/network.models';
import { EquipmentTemplate, TemplateCategory } from '../models/rack-template.models';

interface BulkDraftLike {
  endpointId: number | null;
}

export interface RackPreviewViewModel {
  unitIsOccupied: (unit: number) => boolean;
  itemStartsAtUnit: (unit: number) => PlacedItem | null;
  itemEndsAtUnit: (unit: number) => boolean;
  shouldShowUnitLabel: (unit: number) => boolean;
  getPlacementLabel: (item: PlacedItem) => string;
}

export interface DesignBuilderViewModel {
  isCategoryCollapsed: (category: TemplateCategory) => boolean;
  getConnectionDisplay: (endpointId: number) => string;
}

export interface SelectedItemsViewModel {
  getNetworkMapData: () => NetworkMapData;
  trackByPlacedItemId: (index: number, item: PlacedItem) => number;
  isMovingItem: (itemId: number) => boolean;
  hasPortTracking: (item: PlacedItem) => boolean;
  getAssignedPortCount: (item: PlacedItem) => number;
  getAssignablePortCapacity: (item: PlacedItem) => number;
  isPoeSwitch: (item: PlacedItem) => boolean;
  getPoeUsed: (item: PlacedItem) => number;
  getPoeBudget: (item: PlacedItem) => number;
  getPoeRemaining: (item: PlacedItem) => number;
  isPoeOverBudget: (item: PlacedItem) => boolean;
  getPlacementLabel: (item: PlacedItem) => string;
  getPlacementDescription: (item: PlacedItem) => string;
}

export interface ItemDetailsModalViewModel {
  isSwitchItem: (item: PlacedItem) => boolean;
  getPlacementLabel: (item: PlacedItem) => string;
  getModalItemRackSpan: (item: PlacedItem) => string;
  getTemplateCategoryLabel: (item: PlacedItem) => string;
  hasPortTracking: (item: PlacedItem) => boolean;
  getAssignedPortCount: (item: PlacedItem) => number;
  getAssignablePortCapacity: (item: PlacedItem) => number;
  isPoeSwitch: (item: PlacedItem) => boolean;
  getPoeUsed: (item: PlacedItem) => number;
  getPoeBudget: (item: PlacedItem) => number;
  getReplacementTemplates: (item: PlacedItem) => EquipmentTemplate[];
  getPortNumbers: (item: PlacedItem) => number[];
  trackByTemplateId: (index: number, template: EquipmentTemplate) => string;
  trackByPortNumber: (index: number, portNumber: number) => number;
  trackByEndpointValue: (index: number, endpoint: LinkableEndpoint) => string;
  isPatchPanel: (item: PlacedItem) => boolean;
  getPortSidesForItem: (item: PlacedItem) => PortSide[];
  getPortSideLabel: (side: PortSide) => string;
  getPortLinkValue: (item: PlacedItem, portNumber: number, side: PortSide) => string;
  getLinkableEndpoints: (itemId: number, portNumber: number, side: PortSide) => LinkableEndpoint[];
  updateItemName: (itemId: number, value: string) => void;
  updateItemDescription: (itemId: number, value: string) => void;
  updateItemSwitchRole: (itemId: number, value: SwitchRole) => void;
  replaceItemTemplate: (itemId: number, nextTemplateId: string) => void;
  updatePortLink: (itemId: number, portNumber: number, endpointValue: string, side: PortSide) => void;
}

@Injectable({ providedIn: 'root' })
export class ViewModelAdapterService {
  createRackPreviewViewModel(viewModel: RackPreviewViewModel): RackPreviewViewModel {
    return viewModel;
  }

  createDesignBuilderViewModel(viewModel: DesignBuilderViewModel): DesignBuilderViewModel {
    return viewModel;
  }

  createSelectedItemsViewModel(viewModel: SelectedItemsViewModel): SelectedItemsViewModel {
    return viewModel;
  }

  createItemDetailsModalViewModel(viewModel: ItemDetailsModalViewModel): ItemDetailsModalViewModel {
    return viewModel;
  }

  createBulkConnectionOptionsGetter(
    resolveOptions: (endpointId: number | null) => CameraBulkConnectionOption[]
  ): (draft: BulkDraftLike) => CameraBulkConnectionOption[] {
    return (draft: BulkDraftLike): CameraBulkConnectionOption[] => resolveOptions(draft.endpointId);
  }
}
