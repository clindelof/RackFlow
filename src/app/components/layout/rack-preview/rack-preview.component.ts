import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PlacedItem } from '../../../models/design.models';

@Component({
  selector: 'app-rack-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './rack-preview.component.html',
  styleUrl: './rack-preview.component.scss'
})
export class RackPreviewComponent {
  @Input({ required: true }) selectedRackUnits = 24;
  @Input({ required: true }) rackUnitNumbers: number[] = [];
  @Input({ required: true }) selectedUnit = 1;
  @Input({ required: true }) dragOverUnit: number | null = null;

  @Input({ required: true }) unitIsOccupied!: (unit: number) => boolean;
  @Input({ required: true }) itemStartsAtUnit!: (unit: number) => PlacedItem | null;
  @Input({ required: true }) itemEndsAtUnit!: (unit: number) => boolean;
  @Input({ required: true }) shouldShowUnitLabel!: (unit: number) => boolean;
  @Input({ required: true }) getPlacementLabel!: (item: PlacedItem) => string;

  @Output() selectUnit = new EventEmitter<number>();
  @Output() itemDragStart = new EventEmitter<{ itemId: number; event: DragEvent }>();
  @Output() itemDragEnd = new EventEmitter<void>();
  @Output() rackDragOver = new EventEmitter<{ unit: number; event: DragEvent }>();
  @Output() rackDrop = new EventEmitter<{ unit: number; event: DragEvent }>();

  trackByRackUnit(_index: number, unit: number): number {
    return unit;
  }
}
