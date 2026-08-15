import type { PlacedItem } from './design.models';
import type { ExternalEndpoint } from './endpoint.models';
import type { RackOption, TemplateCategory } from './rack-template.models';

export interface PlannedRoom {
  id: string;
  name: string;
  roomType: string;
  notes: string;
  externalEndpoints: ExternalEndpoint[];
  nextExternalEndpointId: number;
  cameraListCollapsed?: boolean;
  wirelessApListCollapsed?: boolean;
  ethernetListCollapsed?: boolean;
}

export interface PlannedRackConfiguration {
  id: string;
  roomId: string;
  name: string;
  rackType: string;
  selectedRackUnits: RackOption['units'];
  selectedUnit: number;
  collapsedItemForms: Record<number, boolean>;
  placedItems: PlacedItem[];
}

export interface PersistedRackConfiguration {
  version: 1 | 2;
  selectedTemplateId: string | null;
  pendingComponentName: string;
  pendingComponentDescription: string;
  collapsedCategories: Record<TemplateCategory, boolean>;
  plannedRooms?: PlannedRoom[];
  plannedRacks?: PlannedRackConfiguration[];
  activeRoomId?: string | null;
  activeRackId?: string | null;
  selectedRackUnits: RackOption['units'];
  selectedUnit: number;
  collapsedItemForms: Record<number, boolean>;
  placedItems: PlacedItem[];
  externalEndpoints: ExternalEndpoint[];
  nextExternalEndpointId: number;
  cameraListCollapsed?: boolean;
  wirelessApListCollapsed?: boolean;
  ethernetListCollapsed?: boolean;
}
