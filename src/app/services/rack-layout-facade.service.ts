import { Injectable, inject } from '@angular/core';
import { PlacedItem } from '../models/design.models';
import { EquipmentTemplate } from '../models/rack-template.models';
import { RackItemFacadeService } from './rack-item-facade.service';

@Injectable({ providedIn: 'root' })
export class RackLayoutFacadeService {
  private readonly rackItemFacadeService = inject(RackItemFacadeService);

  placeTemplateAtUnit(params: {
    template: EquipmentTemplate;
    startUnit: number;
    usePendingDetails: boolean;
    selectedTemplateId: string | null;
    pendingComponentName: string;
    pendingComponentDescription: string;
    nextPlacedItemId: number;
    placedItems: PlacedItem[];
    getDefaultSwitchRole: (template: EquipmentTemplate) => string | undefined;
    canPlaceTemplateAtUnitInItems: (items: PlacedItem[], template: EquipmentTemplate, unit: number) => boolean;
    rearrangeWithInsertion: (existingItems: PlacedItem[], insertedItem: PlacedItem, destinationUnit: number) => PlacedItem[] | null;
  }):
    | {
        ok: true;
        placedItems: PlacedItem[];
        nextPlacedItemId: number;
        message: string;
      }
    | { ok: false; message: string } {
    const result = this.rackItemFacadeService.placeTemplateAtUnit(params);
    if (!result.ok) {
      return { ok: false, message: 'Cannot place template. Rack is full for the selected arrangement.' };
    }

    return {
      ok: true,
      placedItems: result.placedItems,
      nextPlacedItemId: result.nextPlacedItemId,
      message: result.rearranged
        ? `Placed ${result.itemName} and rearranged components to fit.`
        : `Placed ${result.itemName} at ${result.placedAtUnit}U.`
    };
  }

  moveItemWithRearrange(params: {
    placedItems: PlacedItem[];
    itemId: number;
    destinationUnit: number;
    templateName: string;
    getTemplateById: (templateId: string) => EquipmentTemplate | null | undefined;
    canPlaceTemplateAtUnitInItems: (items: PlacedItem[], template: EquipmentTemplate, unit: number) => boolean;
    rearrangeWithInsertion: (existingItems: PlacedItem[], insertedItem: PlacedItem, unit: number) => PlacedItem[] | null;
  }):
    | {
        ok: true;
        placedItems: PlacedItem[];
        movedUnit: number;
        message: string;
      }
    | { ok: false; shouldClearMoveSelection: boolean; message?: string } {
    const result = this.rackItemFacadeService.moveItemWithRearrange({
      placedItems: params.placedItems,
      itemId: params.itemId,
      destinationUnit: params.destinationUnit,
      getTemplateById: params.getTemplateById,
      canPlaceTemplateAtUnitInItems: params.canPlaceTemplateAtUnitInItems,
      rearrangeWithInsertion: params.rearrangeWithInsertion
    });

    if (!result.ok) {
      if (result.reason === 'item_not_found' || result.reason === 'template_not_found') {
        return { ok: false, shouldClearMoveSelection: true };
      }
      return {
        ok: false,
        shouldClearMoveSelection: false,
        message: 'Cannot move item there. Not enough contiguous rack space after rearrange.'
      };
    }

    return {
      ok: true,
      placedItems: result.placedItems,
      movedUnit: result.movedUnit,
      message: result.rearranged
        ? `Moved ${params.templateName} to ${result.movedUnit}U and rearranged components to fit.`
        : `Moved ${params.templateName} to ${result.movedUnit}U.`
    };
  }
}
