import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ExternalEndpoint } from '../../models/endpoint.models';
import { ExternalEndpointType } from '../../models/rack-template.models';

@Component({
  selector: 'app-external-endpoint-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './external-endpoint-section.component.html'
})
export class ExternalEndpointSectionComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input({ required: true }) endpointType!: ExternalEndpointType;
  @Input({ required: true }) namePlaceholder = '';
  @Input({ required: true }) descriptionPlaceholder = 'Description';
  @Input({ required: true }) addButtonLabel = '';
  @Input({ required: true }) bulkButtonLabel = '';
  @Input({ required: true }) listLabel = '';
  @Input({ required: true }) showPoeControls = false;
  @Input({ required: true }) listCollapsed = true;
  @Input({ required: true }) endpoints: ExternalEndpoint[] = [];
  @Input({ required: true }) getConnectionDisplay!: (endpointId: number) => string;

  @Input({ required: true }) newName = '';
  @Output() newNameChange = new EventEmitter<string>();
  @Input({ required: true }) newDescription = '';
  @Output() newDescriptionChange = new EventEmitter<string>();
  @Input() newRequiresPoe = true;
  @Output() newRequiresPoeChange = new EventEmitter<boolean>();
  @Input() newPoeDrawWatts = 0;
  @Output() newPoeDrawWattsChange = new EventEmitter<number>();

  @Output() add = new EventEmitter<void>();
  @Output() toggleList = new EventEmitter<void>();
  @Output() bulkEdit = new EventEmitter<void>();
  @Output() updateName = new EventEmitter<{ id: number; value: string }>();
  @Output() updateDescription = new EventEmitter<{ id: number; value: string }>();
  @Output() updateRequiresPoe = new EventEmitter<{ id: number; value: boolean }>();
  @Output() updatePoeDrawWatts = new EventEmitter<{ id: number; value: number }>();
  @Output() remove = new EventEmitter<number>();
  trackByEndpointId(_index: number, endpoint: ExternalEndpoint): number {
    return endpoint.id;
  }

  onNameChanged(endpointId: number, value: string): void {
    this.updateName.emit({ id: endpointId, value });
  }

  onDescriptionChanged(endpointId: number, value: string): void {
    this.updateDescription.emit({ id: endpointId, value });
  }

  onRequiresPoeChanged(endpointId: number, value: boolean): void {
    this.updateRequiresPoe.emit({ id: endpointId, value });
  }

  onPoeDrawChanged(endpointId: number, value: number): void {
    this.updatePoeDrawWatts.emit({ id: endpointId, value });
  }

  onRemove(endpointId: number): void {
    this.remove.emit(endpointId);
  }
}
