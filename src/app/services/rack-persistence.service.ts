import { Injectable } from '@angular/core';

interface RackOptionLike {
  units: number;
}

interface EquipmentTemplateLike {
  id: string;
  name: string;
  description: string;
  heightU: number;
  ports?: number;
}

interface PlacedItemLike {
  id: number;
  templateId: string;
  startUnit: number;
  customName: string;
  customDescription: string;
  switchRole?: string;
  portAssignments: Record<number, string>;
  patchPanelBackAssignments: Record<number, string>;
}

interface ExternalEndpointLike {
  id: number;
  type: 'camera' | 'wireless-ap' | 'ethernet-jack';
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
  linkAssignment: string;
}

interface PlannedRoomLike {
  id: string;
  name: string;
  roomType: string;
  notes: string;
  externalEndpoints: ExternalEndpointLike[];
  nextExternalEndpointId: number;
  cameraListCollapsed?: boolean;
  wirelessApListCollapsed?: boolean;
  ethernetListCollapsed?: boolean;
}

interface PlannedRackLike<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike> {
  id: string;
  roomId: string;
  name: string;
  rackType: string;
  selectedRackUnits: number;
  selectedUnit: number;
  collapsedItemForms: Record<number, boolean>;
  placedItems: Item[];
}

interface PersistedConfigurationLike<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike> {
  version: 1 | 2;
  selectedTemplateId: string | null;
  pendingComponentName: string;
  pendingComponentDescription: string;
  collapsedCategories: Record<string, boolean>;
  plannedRooms?: PlannedRoomLike[];
  plannedRacks?: PlannedRackLike<Item, Endpoint>[];
  activeRoomId?: string | null;
  activeRackId?: string | null;
  selectedRackUnits: number;
  selectedUnit: number;
  collapsedItemForms: Record<number, boolean>;
  placedItems: Item[];
  externalEndpoints: Endpoint[];
  nextExternalEndpointId: number;
  cameraListCollapsed?: boolean;
  wirelessApListCollapsed?: boolean;
  ethernetListCollapsed?: boolean;
}

interface ApplyConfigurationParams<Template extends EquipmentTemplateLike> {
  config: Partial<PersistedConfigurationLike<PlacedItemLike, ExternalEndpointLike>>;
  rackOptions: RackOptionLike[];
  equipmentTemplates: Template[];
  getTemplateById: (templateId: string) => Template | null;
  sanitizeSwitchRole: (switchRole: string | undefined, templateId: string) => string | undefined;
  normalizePoeWatts: (value: unknown) => number;
  externalTypeLabels: Record<'camera' | 'wireless-ap' | 'ethernet-jack', string>;
  currentSelectedRackUnits: number;
  currentCollapsedCategories: Record<string, boolean>;
}

interface PersistStateParams<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>
  extends PersistedConfigurationLike<Item, Endpoint> {}

export interface AppliedConfigurationResult<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike> {
  plannedRooms: PlannedRoomLike[];
  plannedRacks: PlannedRackLike<Item, Endpoint>[];
  activeRoomId: string | null;
  activeRackId: string | null;
  selectedRackUnits: number;
  selectedUnit: number;
  selectedTemplateId: string | null;
  pendingComponentName: string;
  pendingComponentDescription: string;
  collapsedCategories: Record<string, boolean>;
  collapsedItemForms: Record<number, boolean>;
  placedItems: Item[];
  externalEndpoints: Endpoint[];
  cameraListCollapsed: boolean;
  wirelessApListCollapsed: boolean;
  ethernetListCollapsed: boolean;
  nextPlacedItemId: number;
  nextExternalEndpointId: number;
}

@Injectable({ providedIn: 'root' })
export class RackPersistenceService {
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly persistDelayMs = 250;

  schedulePersist(write: () => void, force = false): void {
    if (force) {
      if (this.persistTimer) {
        clearTimeout(this.persistTimer);
        this.persistTimer = null;
      }
      write();
      return;
    }

    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
    }
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      write();
    }, this.persistDelayMs);
  }

  clearPersistTimer(): void {
    if (!this.persistTimer) {
      return;
    }
    clearTimeout(this.persistTimer);
    this.persistTimer = null;
  }

  saveCurrentDesign<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>(
    storageKey: string,
    state: PersistStateParams<Item, Endpoint>,
  ): void {
    this.writeToStorage(storageKey, this.buildPersistedConfiguration(state));
  }

  loadCurrentDesign<Template extends EquipmentTemplateLike, Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>(
    params: {
      storageKey: string;
      applyConfigurationParams: Omit<ApplyConfigurationParams<Template>, 'config'>;
    },
  ): AppliedConfigurationResult<Item, Endpoint> | null {
    const parsed = this.readFromStorage(params.storageKey);
    if (!parsed) {
      return null;
    }
    return this.applyConfiguration<Template, Item, Endpoint>({
      ...params.applyConfigurationParams,
      config: parsed,
    });
  }

  readFromStorage(storageKey: string): Partial<PersistedConfigurationLike<PlacedItemLike, ExternalEndpointLike>> | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedConfigurationLike<PlacedItemLike, ExternalEndpointLike>>;
      if (parsed.version !== 1 && parsed.version !== 2) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  writeToStorage<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>(
    storageKey: string,
    payload: PersistedConfigurationLike<Item, Endpoint>,
  ): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore storage failures
    }
  }

  buildPersistedConfiguration<Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>(
    params: PersistStateParams<Item, Endpoint>,
  ): PersistedConfigurationLike<Item, Endpoint> {
    return {
      ...params,
      version: 2,
    };
  }

  applyConfiguration<Template extends EquipmentTemplateLike, Item extends PlacedItemLike, Endpoint extends ExternalEndpointLike>(
    params: ApplyConfigurationParams<Template>,
  ): AppliedConfigurationResult<Item, Endpoint> {
    const validRackSizes = new Set(params.rackOptions.map((option) => option.units));

    const sanitizeExternalEndpoints = (
      rawExternalEndpoints: unknown,
    ) => {
      const validExternalEndpoints = (Array.isArray(rawExternalEndpoints) ? rawExternalEndpoints : [])
        .filter((endpoint): endpoint is ExternalEndpointLike => {
          if (!endpoint || typeof endpoint !== 'object') {
            return false;
          }
          return (
            Number.isFinite(endpoint.id) &&
            (endpoint.type === 'camera' || endpoint.type === 'wireless-ap' || endpoint.type === 'ethernet-jack')
          );
        })
        .map((endpoint) => ({
          id: Number(endpoint.id),
          type: endpoint.type,
          name: endpoint.name || `${params.externalTypeLabels[endpoint.type]} ${endpoint.id}`,
          description: endpoint.description || '',
          requiresPoe: endpoint.type === 'camera' || endpoint.type === 'wireless-ap' ? Boolean(endpoint.requiresPoe) : false,
          poeDrawWatts:
            endpoint.type === 'camera' || endpoint.type === 'wireless-ap' ? params.normalizePoeWatts(endpoint.poeDrawWatts) : 0,
          linkAssignment: typeof endpoint.linkAssignment === 'string' ? endpoint.linkAssignment : '',
        })) as Endpoint[];

      return {
        validExternalEndpoints,
        nextExternalEndpointId: Math.max(
          1,
          ...validExternalEndpoints.map((endpoint) => endpoint.id + 1),
        ),
      };
    };

    const sanitizeRackState = (
      rackUnitsValue: number,
      selectedUnitValue: number,
      rawItems: unknown,
    ) => {
      const rackUnits = validRackSizes.has(rackUnitsValue) ? Number(rackUnitsValue) : params.currentSelectedRackUnits;
      const validItems = (Array.isArray(rawItems) ? rawItems : [])
        .filter((item): item is PlacedItemLike => {
          if (!item || typeof item !== 'object') {
            return false;
          }
          const template = params.getTemplateById(item.templateId);
          if (!template) {
            return false;
          }
          const startUnit = item.startUnit;
          const endUnit = startUnit - template.heightU + 1;
          return Number.isFinite(startUnit) && startUnit <= rackUnits && endUnit >= 1;
        })
        .map((item) => ({
          id: Number(item.id),
          templateId: item.templateId,
          startUnit: Number(item.startUnit),
          customName: item.customName || params.getTemplateById(item.templateId)?.name || 'Component',
          customDescription: item.customDescription || params.getTemplateById(item.templateId)?.description || '',
          switchRole: params.sanitizeSwitchRole(item.switchRole, item.templateId),
          portAssignments: this.sanitizePortAssignments(item.templateId, item.portAssignments, params.getTemplateById),
          patchPanelBackAssignments: this.sanitizePortAssignments(item.templateId, item.patchPanelBackAssignments, params.getTemplateById),
        })) as Item[];

      return {
        rackUnits,
        selectedUnit: Math.min(Math.max(1, Number(selectedUnitValue) || rackUnits), rackUnits),
        validItems,
      };
    };

    const selectedTemplateId =
      typeof params.config.selectedTemplateId === 'string' &&
      params.equipmentTemplates.some((template) => template.id === params.config.selectedTemplateId)
        ? params.config.selectedTemplateId
        : null;

    const plannedRooms = (Array.isArray(params.config.plannedRooms) ? params.config.plannedRooms : [])
      .filter((room): room is PlannedRoomLike => !!room && typeof room === 'object' && typeof room.id === 'string')
      .map((room) => {
        const sanitizedEndpoints = sanitizeExternalEndpoints(room.externalEndpoints);
        return {
          id: room.id,
          name: room.name || 'Telecom Room',
          roomType: room.roomType || 'telecom-room',
          notes: room.notes || '',
          externalEndpoints: sanitizedEndpoints.validExternalEndpoints,
          nextExternalEndpointId: Math.max(1, Number(room.nextExternalEndpointId) || 1, sanitizedEndpoints.nextExternalEndpointId),
          cameraListCollapsed: typeof room.cameraListCollapsed === 'boolean' ? room.cameraListCollapsed : true,
          wirelessApListCollapsed: typeof room.wirelessApListCollapsed === 'boolean' ? room.wirelessApListCollapsed : true,
          ethernetListCollapsed: typeof room.ethernetListCollapsed === 'boolean' ? room.ethernetListCollapsed : true,
        };
      });

    if (!plannedRooms.length) {
      plannedRooms.push({
        id: 'room-1',
        name: 'Main Telecom Room',
        roomType: 'telecom-room',
        notes: '',
        externalEndpoints: [],
        nextExternalEndpointId: 1,
        cameraListCollapsed: true,
        wirelessApListCollapsed: true,
        ethernetListCollapsed: true,
      });
    }

    const rawPlannedRacks = Array.isArray(params.config.plannedRacks) ? params.config.plannedRacks : [];
    let plannedRacks = rawPlannedRacks
      .filter((rack): rack is PlannedRackLike<Item, Endpoint> => !!rack && typeof rack === 'object' && typeof rack.id === 'string')
      .map((rack) => {
        const sanitized = sanitizeRackState(rack.selectedRackUnits, rack.selectedUnit, rack.placedItems);
        return {
          id: rack.id,
          roomId: plannedRooms.some((room) => room.id === rack.roomId) ? rack.roomId : plannedRooms[0].id,
          name: rack.name || 'Rack',
          rackType: rack.rackType || 'cabinet',
          selectedRackUnits: sanitized.rackUnits,
          selectedUnit: sanitized.selectedUnit,
          collapsedItemForms: rack.collapsedItemForms ?? {},
          placedItems: sanitized.validItems,
        };
      });

    for (const rawRack of rawPlannedRacks) {
      if (!rawRack || typeof rawRack !== 'object' || typeof rawRack.roomId !== 'string') {
        continue;
      }
      const targetRoom = plannedRooms.find((room) => room.id === rawRack.roomId);
      if (!targetRoom) {
        continue;
      }
      const legacyEndpoints = sanitizeExternalEndpoints((rawRack as PlannedRackLike<Item, Endpoint> & { externalEndpoints?: unknown }).externalEndpoints);
      if (!legacyEndpoints.validExternalEndpoints.length) {
        continue;
      }
      targetRoom.externalEndpoints = [...targetRoom.externalEndpoints, ...legacyEndpoints.validExternalEndpoints];
      targetRoom.nextExternalEndpointId = Math.max(targetRoom.nextExternalEndpointId, legacyEndpoints.nextExternalEndpointId);
    }

    if (!plannedRacks.length) {
      const legacyRack = sanitizeRackState(
        params.config.selectedRackUnits as number,
        params.config.selectedUnit as number,
        params.config.placedItems,
      );
      const legacyEndpoints = sanitizeExternalEndpoints(params.config.externalEndpoints);
      plannedRooms[0] = {
        ...plannedRooms[0],
        externalEndpoints: legacyEndpoints.validExternalEndpoints,
        nextExternalEndpointId: Math.max(1, Number(params.config.nextExternalEndpointId) || 1, legacyEndpoints.nextExternalEndpointId),
        cameraListCollapsed: typeof params.config.cameraListCollapsed === 'boolean' ? params.config.cameraListCollapsed : true,
        wirelessApListCollapsed: typeof params.config.wirelessApListCollapsed === 'boolean' ? params.config.wirelessApListCollapsed : true,
        ethernetListCollapsed: typeof params.config.ethernetListCollapsed === 'boolean' ? params.config.ethernetListCollapsed : true,
      };
      plannedRacks = [{
        id: 'rack-1',
        roomId: plannedRooms[0].id,
        name: 'Primary Rack',
        rackType: 'cabinet',
        selectedRackUnits: legacyRack.rackUnits,
        selectedUnit: legacyRack.selectedUnit,
        collapsedItemForms: params.config.collapsedItemForms ?? {},
        placedItems: legacyRack.validItems,
      }];
    }

    const activeRoomId = plannedRooms.some((room) => room.id === params.config.activeRoomId)
      ? params.config.activeRoomId ?? plannedRooms[0].id
      : plannedRooms[0].id;
    const racksForActiveRoom = plannedRacks.filter((rack) => rack.roomId === activeRoomId);
    const activeRackId = racksForActiveRoom.some((rack) => rack.id === params.config.activeRackId)
      ? params.config.activeRackId ?? racksForActiveRoom[0]?.id ?? plannedRacks[0].id
      : racksForActiveRoom[0]?.id ?? plannedRacks[0].id;
    const activeRack = plannedRacks.find((rack) => rack.id === activeRackId) ?? plannedRacks[0];
    const activeRoom = plannedRooms.find((room) => room.id === activeRoomId) ?? plannedRooms[0];

    return {
      plannedRooms,
      plannedRacks,
      activeRoomId,
      activeRackId,
      selectedRackUnits: activeRack.selectedRackUnits,
      selectedUnit: activeRack.selectedUnit,
      selectedTemplateId,
      pendingComponentName: typeof params.config.pendingComponentName === 'string' ? params.config.pendingComponentName : '',
      pendingComponentDescription:
        typeof params.config.pendingComponentDescription === 'string' ? params.config.pendingComponentDescription : '',
      collapsedCategories: {
        ...params.currentCollapsedCategories,
        ...(params.config.collapsedCategories ?? {}),
      },
      collapsedItemForms: activeRack.collapsedItemForms ?? {},
      placedItems: activeRack.placedItems,
      externalEndpoints: activeRoom.externalEndpoints,
      cameraListCollapsed: activeRoom.cameraListCollapsed ?? true,
      wirelessApListCollapsed: activeRoom.wirelessApListCollapsed ?? true,
      ethernetListCollapsed: activeRoom.ethernetListCollapsed ?? true,
      nextPlacedItemId: Math.max(1, ...plannedRacks.flatMap((rack) => rack.placedItems.map((item) => item.id + 1))),
      nextExternalEndpointId: Math.max(1, ...plannedRooms.map((room) => room.nextExternalEndpointId || 1)),
    };
  }

  private sanitizePortAssignments<Template extends EquipmentTemplateLike>(
    templateId: string,
    value: unknown,
    getTemplateById: (templateId: string) => Template | null,
  ): Record<number, string> {
    const template = getTemplateById(templateId);
    const totalPorts = template?.ports ?? 0;
    if (!totalPorts || typeof value !== 'object' || value === null) {
      return {};
    }

    const assignments: Record<number, string> = {};
    for (const [key, rawAssignment] of Object.entries(value as Record<string, unknown>)) {
      const port = Number(key);
      if (!Number.isInteger(port) || port < 1 || port > totalPorts) {
        continue;
      }
      if (typeof rawAssignment !== 'string') {
        continue;
      }
      assignments[port] = rawAssignment;
    }
    return assignments;
  }
}
