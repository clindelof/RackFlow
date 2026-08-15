import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { PlacedItem } from '../../models/design.models';

@Component({
  selector: 'app-placed-item-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './placed-item-card.component.html',
  styleUrl: './placed-item-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlacedItemCardComponent {
  @Input({ required: true }) item!: PlacedItem;
  @Input({ required: true }) isMovingItem = false;
  @Input({ required: true }) hasPortTracking = false;
  @Input({ required: true }) assignedPortCount = 0;
  @Input({ required: true }) assignablePortCapacity = 0;
  @Input({ required: true }) isPoeSwitch = false;
  @Input({ required: true }) poeUsed = 0;
  @Input({ required: true }) poeBudget = 0;
  @Input({ required: true }) poeRemaining = 0;
  @Input({ required: true }) isPoeOverBudget = false;
  @Input({ required: true }) placementLabel = '';
  @Input({ required: true }) placementDescription = '';

  @Output() move = new EventEmitter<number>();
  @Output() remove = new EventEmitter<number>();
  @Output() selectItem = new EventEmitter<number>();
}
