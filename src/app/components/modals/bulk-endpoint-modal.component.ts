import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BulkDraftRow,
  CameraBulkConnectionOption,
} from '../../models/endpoint.models';

@Component({
  selector: 'app-bulk-endpoint-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bulk-endpoint-modal.component.html'
})
export class BulkEndpointModalComponent {
  @Input({ required: true }) isOpen = false;
  @Input({ required: true }) title = '';
  @Input({ required: true }) subtitle = '';
  @Input({ required: true }) addRowLabel = '';
  @Input({ required: true }) applyLabel = '';
  @Input({ required: true }) emptyMessage = '';
  @Input({ required: true }) errorMessage = '';
  @Input({ required: true }) showPoeControls = false;
  @Input({ required: true }) drafts: BulkDraftRow[] = [];
  @Input({ required: true }) getConnectionOptions!: (draft: BulkDraftRow) => CameraBulkConnectionOption[];

  @Output() close = new EventEmitter<void>();
  @Output() addRow = new EventEmitter<void>();
  @Output() apply = new EventEmitter<void>();
  @Output() removeUnsavedRow = new EventEmitter<number>();

  trackByDraftId(_index: number, draft: BulkDraftRow): number {
    return draft.draftId;
  }

  trackByOptionValue(_index: number, option: CameraBulkConnectionOption): string {
    return option.value;
  }
}
