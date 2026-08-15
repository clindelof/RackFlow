import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LinkableEndpoint, PlacedItem, PortSide, SwitchRole } from '../../models/design.models';
import { EquipmentTemplate } from '../../models/rack-template.models';

@Component({
  selector: 'app-item-details-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './item-details-modal.component.html'
})
export class ItemDetailsModalComponent {
  @Input({ required: true }) isOpen = false;
  @Input({ required: true }) isLoading = false;
  @Input({ required: true }) portOptionsVersion = 0;
  @Input({ required: true }) pendingItem: PlacedItem | null = null;
  @Input({ required: true }) selectedItem: PlacedItem | null = null;

  @Input({ required: true }) getPlacementLabel!: (item: PlacedItem) => string;
  @Input({ required: true }) getModalItemRackSpan!: (item: PlacedItem) => string;
  @Input({ required: true }) getTemplateCategoryLabel!: (item: PlacedItem) => string;
  @Input({ required: true }) hasPortTracking!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getAssignedPortCount!: (item: PlacedItem) => number;
  @Input({ required: true }) getAssignablePortCapacity!: (item: PlacedItem) => number;
  @Input({ required: true }) isPoeSwitch!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getPoeUsed!: (item: PlacedItem) => number;
  @Input({ required: true }) getPoeBudget!: (item: PlacedItem) => number;
  @Input({ required: true }) isSwitchItem!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getReplacementTemplates!: (item: PlacedItem) => EquipmentTemplate[];
  @Input({ required: true }) trackByTemplateId!: (_index: number, template: EquipmentTemplate) => string;
  @Input({ required: true }) getPortNumbers!: (item: PlacedItem) => number[];
  @Input({ required: true }) trackByPortNumber!: (_index: number, portNumber: number) => number;
  @Input({ required: true }) isPatchPanel!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getPortSidesForItem!: (item: PlacedItem) => PortSide[];
  @Input({ required: true }) getPortSideLabel!: (side: PortSide) => string;
  @Input({ required: true }) getPortLinkValue!: (item: PlacedItem, portNumber: number, side: PortSide) => string;
  @Input({ required: true }) getLinkableEndpoints!: (itemId: number, portNumber: number, side: PortSide) => LinkableEndpoint[];
  @Input({ required: true }) trackByEndpointValue!: (_index: number, endpoint: LinkableEndpoint) => string;
  @Input({ required: true }) updateItemName!: (itemId: number, value: string) => void;
  @Input({ required: true }) updateItemDescription!: (itemId: number, value: string) => void;
  @Input({ required: true }) updateItemSwitchRole!: (itemId: number, value: SwitchRole) => void;
  @Input({ required: true }) replaceItemTemplate!: (itemId: number, templateId: string) => void;
  @Input({ required: true }) updatePortLink!: (itemId: number, portNumber: number, value: string, side: PortSide) => void;

  @Output() close = new EventEmitter<void>();
  private portListScrollTop = 0;
  private portListViewportHeight = 480;
  private readonly portRowOverscan = 6;
  private linkableOptionsByPortSide = new Map<string, LinkableEndpoint[]>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedItem'] || changes['isOpen'] || changes['isLoading']) {
      this.portListScrollTop = 0;
    }
    if (changes['selectedItem'] || changes['portOptionsVersion'] || changes['isOpen']) {
      this.rebuildLinkableEndpointOptions();
    }
  }

  onPortListScroll(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }
    this.portListScrollTop = target.scrollTop;
    this.portListViewportHeight = target.clientHeight || this.portListViewportHeight;
  }

  getVisiblePortNumbers(item: PlacedItem): number[] {
    const ports = this.getPortNumbers(item);
    if (ports.length <= 36) {
      return ports;
    }
    const state = this.getPortVirtualState(item, ports.length);
    return ports.slice(state.startIndex, state.endIndex);
  }

  getPortVirtualTopSpacer(item: PlacedItem): number {
    const ports = this.getPortNumbers(item);
    if (ports.length <= 36) {
      return 0;
    }
    return this.getPortVirtualState(item, ports.length).topSpacerPx;
  }

  getPortVirtualBottomSpacer(item: PlacedItem): number {
    const ports = this.getPortNumbers(item);
    if (ports.length <= 36) {
      return 0;
    }
    return this.getPortVirtualState(item, ports.length).bottomSpacerPx;
  }

  trackByPortSide(_index: number, side: PortSide): PortSide {
    return side;
  }

  getPrecomputedLinkableEndpoints(item: PlacedItem, portNumber: number, side: PortSide): LinkableEndpoint[] {
    const key = this.getPortSideKey(item.id, portNumber, side);
    return this.linkableOptionsByPortSide.get(key) ?? [];
  }

  private getPortVirtualState(
    item: PlacedItem,
    totalPorts: number
  ): { startIndex: number; endIndex: number; topSpacerPx: number; bottomSpacerPx: number } {
    const rowHeight = this.getEstimatedPortRowHeight(item);
    const startIndex = Math.max(0, Math.floor(this.portListScrollTop / rowHeight) - this.portRowOverscan);
    const visibleRows = Math.ceil(this.portListViewportHeight / rowHeight) + this.portRowOverscan * 2;
    const endIndex = Math.min(totalPorts, startIndex + visibleRows);
    const topSpacerPx = startIndex * rowHeight;
    const bottomSpacerPx = Math.max(0, (totalPorts - endIndex) * rowHeight);
    return { startIndex, endIndex, topSpacerPx, bottomSpacerPx };
  }

  private getEstimatedPortRowHeight(item: PlacedItem): number {
    const sideCount = this.getPortSidesForItem(item).length;
    return sideCount > 1 ? 74 : 44;
  }

  private rebuildLinkableEndpointOptions(): void {
    this.linkableOptionsByPortSide.clear();
    if (!this.isOpen || !this.selectedItem || this.isLoading) {
      return;
    }

    const modalItem = this.selectedItem;
    if (!this.hasPortTracking(modalItem)) {
      return;
    }

    const sides = this.getPortSidesForItem(modalItem);
    const ports = this.getPortNumbers(modalItem);
    for (const port of ports) {
      for (const side of sides) {
        const key = this.getPortSideKey(modalItem.id, port, side);
        this.linkableOptionsByPortSide.set(key, this.getLinkableEndpoints(modalItem.id, port, side));
      }
    }
  }

  private getPortSideKey(itemId: number, portNumber: number, side: PortSide): string {
    return `${itemId}:${portNumber}:${side}`;
  }
}
