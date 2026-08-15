import { Injectable } from '@angular/core';

interface RackTemplateLike {
  id: string;
  name: string;
  heightU: number;
  description: string;
  category: string;
}

interface RackPlacedItemLike {
  id: number;
  templateId: string;
  startUnit: number;
  customName: string;
  customDescription: string;
  switchRole?: string;
  portAssignments: Record<number, string>;
  patchPanelBackAssignments: Record<number, string>;
}

type PlaceResult<Item extends RackPlacedItemLike> =
  | {
      ok: true;
      placedItems: Item[];
      nextPlacedItemId: number;
      rearranged: boolean;
      itemName: string;
      placedAtUnit: number;
    }
  | { ok: false; nextPlacedItemId: number };

type MoveResult<Item extends RackPlacedItemLike> =
  | { ok: true; placedItems: Item[]; rearranged: boolean; movedUnit: number }
  | { ok: false; reason: 'item_not_found' | 'template_not_found' | 'no_space' };

type ReplaceResult<Item extends RackPlacedItemLike, Template extends RackTemplateLike> =
  | {
      ok: true;
      placedItems: Item[];
      currentTemplate: Template;
      nextTemplate: Template;
      replacementPortCapacity: number;
      replacementSide: 'primary' | 'front';
      rearranged: boolean;
    }
  | { ok: false; reason: 'item_not_found' | 'same_template' | 'template_missing' | 'category_mismatch' | 'no_space' };

type RackDropAction =
  | { kind: 'template'; templateId: string }
  | { kind: 'item'; itemId: number }
  | { kind: 'none' };

@Injectable({ providedIn: 'root' })
export class RackItemFacadeService {
  updateItemName<Item extends RackPlacedItemLike>(placedItems: Item[], itemId: number, value: string): Item[] {
    return placedItems.map((item) => (item.id === itemId ? { ...item, customName: value } : item));
  }

  updateItemDescription<Item extends RackPlacedItemLike>(placedItems: Item[], itemId: number, value: string): Item[] {
    return placedItems.map((item) => (item.id === itemId ? { ...item, customDescription: value } : item));
  }

  updateItemSwitchRole<Item extends RackPlacedItemLike>(
    placedItems: Item[],
    itemId: number,
    value: string,
    isSwitchTemplate: (templateId: string) => boolean,
  ): Item[] {
    return placedItems.map((item) => {
      if (item.id !== itemId) {
        return item;
      }
      if (!isSwitchTemplate(item.templateId)) {
        return item;
      }
      return { ...item, switchRole: value };
    });
  }

  removeItemState<Item extends RackPlacedItemLike>(params: {
    placedItems: Item[];
    collapsedItemForms: Record<number, boolean>;
    itemId: number;
  }): { placedItems: Item[]; collapsedItemForms: Record<number, boolean> } {
    const placedItems = params.placedItems.filter((item) => item.id !== params.itemId);
    const { [params.itemId]: _removed, ...collapsedItemForms } = params.collapsedItemForms;
    return { placedItems, collapsedItemForms };
  }

  placeTemplateAtUnit<Item extends RackPlacedItemLike, Template extends RackTemplateLike>(params: {
    template: Template;
    startUnit: number;
    usePendingDetails: boolean;
    selectedTemplateId: string | null;
    pendingComponentName: string;
    pendingComponentDescription: string;
    nextPlacedItemId: number;
    placedItems: Item[];
    getDefaultSwitchRole: (template: Template) => string | undefined;
    canPlaceTemplateAtUnitInItems: (items: Item[], template: Template, startUnit: number) => boolean;
    rearrangeWithInsertion: (existingItems: Item[], insertedItem: Item, destinationUnit: number) => Item[] | null;
  }): PlaceResult<Item> {
    const _selectedTemplateId = params.selectedTemplateId;
    void _selectedTemplateId;

    const itemToPlace = {
      id: params.nextPlacedItemId,
      templateId: params.template.id,
      startUnit: params.startUnit,
      customName: (params.usePendingDetails ? params.pendingComponentName : params.template.name).trim() || params.template.name,
      customDescription:
        (params.usePendingDetails ? params.pendingComponentDescription : params.template.description).trim() ||
        params.template.description,
      switchRole: params.getDefaultSwitchRole(params.template),
      portAssignments: {},
      patchPanelBackAssignments: {}
    } as Item;

    if (params.canPlaceTemplateAtUnitInItems(params.placedItems, params.template, params.startUnit)) {
      return {
        ok: true,
        placedItems: [...params.placedItems, itemToPlace],
        nextPlacedItemId: params.nextPlacedItemId + 1,
        rearranged: false,
        itemName: itemToPlace.customName,
        placedAtUnit: params.startUnit
      };
    }

    const rearranged = params.rearrangeWithInsertion(params.placedItems, itemToPlace, params.startUnit);
    if (!rearranged) {
      return { ok: false, nextPlacedItemId: params.nextPlacedItemId };
    }

    return {
      ok: true,
      placedItems: rearranged,
      nextPlacedItemId: params.nextPlacedItemId + 1,
      rearranged: true,
      itemName: itemToPlace.customName,
      placedAtUnit: params.startUnit
    };
  }

  moveItemWithRearrange<Item extends RackPlacedItemLike, Template extends RackTemplateLike>(params: {
    placedItems: Item[];
    itemId: number;
    destinationUnit: number;
    getTemplateById: (templateId: string) => Template | null | undefined;
    canPlaceTemplateAtUnitInItems: (items: Item[], template: Template, startUnit: number) => boolean;
    rearrangeWithInsertion: (existingItems: Item[], insertedItem: Item, destinationUnit: number) => Item[] | null;
  }): MoveResult<Item> {
    const item = params.placedItems.find((candidate) => candidate.id === params.itemId);
    if (!item) {
      return { ok: false, reason: 'item_not_found' };
    }

    const template = params.getTemplateById(item.templateId);
    if (!template) {
      return { ok: false, reason: 'template_not_found' };
    }

    const remainingItems = params.placedItems.filter((candidate) => candidate.id !== params.itemId);
    if (params.canPlaceTemplateAtUnitInItems(remainingItems, template, params.destinationUnit)) {
      return {
        ok: true,
        placedItems: params.placedItems.map((candidate) =>
          candidate.id === params.itemId ? ({ ...candidate, startUnit: params.destinationUnit } as Item) : candidate
        ),
        rearranged: false,
        movedUnit: params.destinationUnit
      };
    }

    const rearranged = params.rearrangeWithInsertion(
      remainingItems,
      { ...item, startUnit: params.destinationUnit } as Item,
      params.destinationUnit
    );
    if (!rearranged) {
      return { ok: false, reason: 'no_space' };
    }

    const moved = rearranged.find((candidate) => candidate.id === params.itemId);
    return {
      ok: true,
      placedItems: rearranged,
      rearranged: true,
      movedUnit: moved?.startUnit ?? params.destinationUnit
    };
  }

  replaceItemTemplate<Item extends RackPlacedItemLike, Template extends RackTemplateLike & { ports?: number }>(params: {
    placedItems: Item[];
    itemId: number;
    nextTemplateId: string;
    selectedRackUnits: number;
    getTemplateById: (templateId: string) => Template | null | undefined;
    sanitizeSwitchRole: (switchRole: string | undefined, templateId: string) => string | undefined;
    canPlaceTemplateAtUnitInItems: (items: Item[], template: Template, startUnit: number) => boolean;
    packOrderedItems: (items: Item[], rackUnits: number) => Item[] | null;
  }): ReplaceResult<Item, Template> {
    const currentItem = params.placedItems.find((item) => item.id === params.itemId);
    if (!currentItem) {
      return { ok: false, reason: 'item_not_found' };
    }
    if (currentItem.templateId === params.nextTemplateId) {
      return { ok: false, reason: 'same_template' };
    }

    const currentTemplate = params.getTemplateById(currentItem.templateId);
    const nextTemplate = params.getTemplateById(params.nextTemplateId);
    if (!currentTemplate || !nextTemplate) {
      return { ok: false, reason: 'template_missing' };
    }
    if (currentTemplate.category !== nextTemplate.category) {
      return { ok: false, reason: 'category_mismatch' };
    }

    const candidateItem = {
      ...currentItem,
      templateId: nextTemplate.id,
      switchRole: params.sanitizeSwitchRole(currentItem.switchRole, nextTemplate.id)
    } as Item;
    const remaining = params.placedItems.filter((item) => item.id !== params.itemId);

    let nextLayout: Item[] | null;
    if (params.canPlaceTemplateAtUnitInItems(remaining, nextTemplate, currentItem.startUnit)) {
      nextLayout = params.placedItems.map((item) => (item.id === params.itemId ? candidateItem : item));
    } else {
      const ordered = params.placedItems
        .slice()
        .sort((a, b) => b.startUnit - a.startUnit)
        .map((item) => (item.id === params.itemId ? candidateItem : item));
      nextLayout = params.packOrderedItems(ordered, params.selectedRackUnits);
    }
    if (!nextLayout) {
      return { ok: false, reason: 'no_space' };
    }

    const currentStartById = new Map(params.placedItems.map((item) => [item.id, item.startUnit]));
    const rearranged = nextLayout.some((item) => (currentStartById.get(item.id) ?? item.startUnit) !== item.startUnit);

    return {
      ok: true,
      placedItems: nextLayout,
      currentTemplate,
      nextTemplate,
      replacementPortCapacity: nextTemplate.ports ?? 0,
      replacementSide: currentTemplate.category === 'patch-panel' ? 'front' : 'primary',
      rearranged
    };
  }

  getRackDropAction(params: {
    draggedTemplateId: string | null;
    draggedItemId: number | null;
    dataTransferTemplateId: string;
    dataTransferItemId: string;
  }): RackDropAction {
    const droppedTemplateId = params.draggedTemplateId ?? params.dataTransferTemplateId ?? '';
    if (droppedTemplateId) {
      return { kind: 'template', templateId: droppedTemplateId };
    }

    const candidateItemId = params.draggedItemId ?? Number(params.dataTransferItemId);
    if (!Number.isInteger(candidateItemId) || candidateItemId < 1) {
      return { kind: 'none' };
    }
    return { kind: 'item', itemId: candidateItemId };
  }

  getRackDragEffect(params: { draggedItemId: number | null; draggedTemplateId: string | null; dataTransferItemId: string; dataTransferTemplateId: string; }): 'move' | 'copy' | null {
    const hasDraggedItem = params.draggedItemId !== null || !!params.dataTransferItemId;
    const hasDraggedTemplate = params.draggedTemplateId !== null || !!params.dataTransferTemplateId;
    if (!hasDraggedItem && !hasDraggedTemplate) {
      return null;
    }
    return hasDraggedItem ? 'move' : 'copy';
  }
}
