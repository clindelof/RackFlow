import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PlacedItem } from '../../../models/design.models';
import { NetworkMapBranch, NetworkMapData } from '../../../models/network.models';
import { PlacedItemCardComponent } from '../../cards/placed-item-card.component';

@Component({
  selector: 'app-selected-items-panel',
  standalone: true,
  imports: [CommonModule, PlacedItemCardComponent],
  templateUrl: './selected-items-panel.component.html',
  styleUrl: './selected-items-panel.component.scss'
})
export class SelectedItemsPanelComponent {
  @Input({ required: true }) items: PlacedItem[] = [];
  @Input({ required: true }) networkMap: NetworkMapData = { trunks: [], branches: [], rooms: [] };
  @Input({ required: true }) totalRooms = 0;
  @Input({ required: true }) totalRacks = 0;
  @Input({ required: true }) totalEndpoints = 0;
  @Input({ required: true }) nextActionTitle = '';
  @Input({ required: true }) nextActionDetail = '';
  @Input({ required: true }) trackByPlacedItemId!: (index: number, item: PlacedItem) => number;
  @Input({ required: true }) isMovingItem!: (itemId: number) => boolean;
  @Input({ required: true }) hasPortTracking!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getAssignedPortCount!: (item: PlacedItem) => number;
  @Input({ required: true }) getAssignablePortCapacity!: (item: PlacedItem) => number;
  @Input({ required: true }) isPoeSwitch!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getPoeUsed!: (item: PlacedItem) => number;
  @Input({ required: true }) getPoeBudget!: (item: PlacedItem) => number;
  @Input({ required: true }) getPoeRemaining!: (item: PlacedItem) => number;
  @Input({ required: true }) isPoeOverBudget!: (item: PlacedItem) => boolean;
  @Input({ required: true }) getPlacementLabel!: (item: PlacedItem) => string;
  @Input({ required: true }) getPlacementDescription!: (item: PlacedItem) => string;

  @Output() itemDragStart = new EventEmitter<{ itemId: number; event: DragEvent }>();
  @Output() itemDragEnd = new EventEmitter<void>();
  @Output() selectItem = new EventEmitter<number>();
  @Output() moveItem = new EventEmitter<number>();
  @Output() removeItem = new EventEmitter<number>();
  @Output() openNetworkMapVisual = new EventEmitter<void>();
  @Output() printNetworkTopology = new EventEmitter<void>();

  trackByBranchItemId(_index: number, branch: NetworkMapBranch): number {
    return branch.branchItemId;
  }
}
