import { Injectable } from '@angular/core';

interface EquipmentTemplateLike {
  heightU: number;
}

interface PlacedItemLike {
  templateId: string;
  startUnit: number;
}

@Injectable({ providedIn: 'root' })
export class RackLayoutService {
  rearrangeItemsForRackSize<T extends PlacedItemLike>(
    items: T[],
    newRackUnits: number,
    getTemplateById: (templateId: string) => EquipmentTemplateLike | null
  ): T[] | null {
    return this.packOrderedItems(
      [...items].sort((a, b) => b.startUnit - a.startUnit),
      newRackUnits,
      getTemplateById
    );
  }

  rearrangeWithInsertion<T extends PlacedItemLike>(
    existingItems: T[],
    insertedItem: T,
    destinationUnit: number,
    rackUnits: number,
    getTemplateById: (templateId: string) => EquipmentTemplateLike | null
  ): T[] | null {
    const orderedItems = [...existingItems].sort((a, b) => b.startUnit - a.startUnit);
    let insertionIndex = orderedItems.findIndex((item) => item.startUnit < destinationUnit);
    if (insertionIndex === -1) {
      insertionIndex = orderedItems.length;
    }
    orderedItems.splice(insertionIndex, 0, insertedItem);
    return this.packOrderedItems(orderedItems, rackUnits, getTemplateById);
  }

  canPlaceTemplateAtUnitInItems<T extends PlacedItemLike>(
    items: T[],
    template: EquipmentTemplateLike,
    startUnit: number,
    rackUnits: number,
    getTemplateById: (templateId: string) => EquipmentTemplateLike | null
  ): boolean {
    const endUnit = startUnit - template.heightU + 1;
    if (endUnit < 1 || startUnit > rackUnits) {
      return false;
    }

    for (const unit of Array.from({ length: template.heightU }, (_, index) => startUnit - index)) {
      const occupied = items.some((item) => {
        const itemTemplate = getTemplateById(item.templateId);
        if (!itemTemplate) {
          return false;
        }
        const itemEndUnit = item.startUnit - itemTemplate.heightU + 1;
        return unit <= item.startUnit && unit >= itemEndUnit;
      });
      if (occupied) {
        return false;
      }
    }

    return true;
  }

  packOrderedItems<T extends PlacedItemLike>(
    orderedItems: T[],
    rackUnits: number,
    getTemplateById: (templateId: string) => EquipmentTemplateLike | null
  ): T[] | null {
    const packed: T[] = [];
    let nextStartUnit = rackUnits;

    for (const item of orderedItems) {
      const template = getTemplateById(item.templateId);
      if (!template || template.heightU > rackUnits) {
        return null;
      }

      const endUnit = nextStartUnit - template.heightU + 1;
      if (endUnit < 1) {
        return null;
      }

      packed.push({ ...item, startUnit: nextStartUnit });
      nextStartUnit = endUnit - 1;
    }

    return packed;
  }
}
