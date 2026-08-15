import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ExternalEndpoint } from '../../../models/endpoint.models';
import { EquipmentTemplate, RackOption, TemplateCategory, ExternalEndpointType } from '../../../models/rack-template.models';
import { ExternalEndpointSectionComponent } from '../../endpoints/external-endpoint-section.component';

type BuilderTab = 'hardware' | 'camera' | 'wireless-ap' | 'ethernet-jack';

@Component({
  selector: 'app-design-builder-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, ExternalEndpointSectionComponent],
  templateUrl: './design-builder-panel.component.html',
  styleUrl: './design-builder-panel.component.scss'
})
export class DesignBuilderPanelComponent {
  activeTab: BuilderTab = 'hardware';

  @Input({ required: true }) rackOptions: RackOption[] = [];
  @Input({ required: true }) selectedRackUnits: RackOption['units'] = 24;
  @Input({ required: true }) categoryOrder: TemplateCategory[] = [];
  @Input({ required: true }) categoryLabels: Record<TemplateCategory, string> = {
    switch: 'Switches',
    'patch-panel': 'Patch Panels',
    firewall: 'Firewall Appliances',
    ups: 'UPSs',
    server: 'Servers'
  };
  @Input({ required: true }) templates: EquipmentTemplate[] = [];
  @Input({ required: true }) selectedTemplateId: string | null = null;
  @Input({ required: true }) selectedTemplate: EquipmentTemplate | null = null;
  @Input({ required: true }) selectedUnit = 1;
  @Input({ required: true }) activeRoomName = '';
  @Input({ required: true }) activeRoomType = '';
  @Input({ required: true }) activeRackName = '';
  @Input({ required: true }) activeRoomEndpointCount = 0;
  @Input({ required: true }) activeRoomRackCount = 0;
  @Input({ required: true }) pendingComponentName = '';
  @Input({ required: true }) pendingComponentDescription = '';
  @Input({ required: true }) movingItemId: number | null = null;
  @Input({ required: true }) isCategoryCollapsed!: (category: TemplateCategory) => boolean;

  @Input({ required: true }) cameraListCollapsed = true;
  @Input({ required: true }) cameraEndpoints: ExternalEndpoint[] = [];
  @Input({ required: true }) newCameraName = '';
  @Input({ required: true }) newCameraDescription = '';
  @Input({ required: true }) newCameraRequiresPoe = true;
  @Input({ required: true }) newCameraPoeDrawWatts = 0;

  @Input({ required: true }) wirelessApListCollapsed = true;
  @Input({ required: true }) wirelessApEndpoints: ExternalEndpoint[] = [];
  @Input({ required: true }) newWirelessApName = '';
  @Input({ required: true }) newWirelessApDescription = '';
  @Input({ required: true }) newWirelessApRequiresPoe = true;
  @Input({ required: true }) newWirelessApPoeDrawWatts = 0;

  @Input({ required: true }) ethernetListCollapsed = true;
  @Input({ required: true }) ethernetEndpoints: ExternalEndpoint[] = [];
  @Input({ required: true }) newEthernetJackName = '';
  @Input({ required: true }) newEthernetJackDescription = '';

  @Input({ required: true }) getConnectionDisplay!: (endpointId: number) => string;

  @Output() selectRack = new EventEmitter<RackOption['units']>();
  @Output() toggleCategory = new EventEmitter<TemplateCategory>();
  @Output() selectTemplate = new EventEmitter<string>();
  @Output() templateDragStart = new EventEmitter<{ templateId: string; event: DragEvent }>();
  @Output() templateDragEnd = new EventEmitter<void>();
  @Output() pendingComponentNameChange = new EventEmitter<string>();
  @Output() pendingComponentDescriptionChange = new EventEmitter<string>();
  @Output() placeSelectedTemplate = new EventEmitter<void>();
  @Output() cancelMove = new EventEmitter<void>();

  @Output() addExternalEndpoint = new EventEmitter<ExternalEndpointType>();
  @Output() toggleCameraList = new EventEmitter<void>();
  @Output() openCameraBulk = new EventEmitter<void>();
  @Output() updateEndpointName = new EventEmitter<{ id: number; value: string }>();
  @Output() updateEndpointDescription = new EventEmitter<{ id: number; value: string }>();
  @Output() updateEndpointRequiresPoe = new EventEmitter<{ id: number; value: boolean }>();
  @Output() updateEndpointPoeDraw = new EventEmitter<{ id: number; value: number }>();
  @Output() removeEndpoint = new EventEmitter<number>();

  @Output() newCameraNameChange = new EventEmitter<string>();
  @Output() newCameraDescriptionChange = new EventEmitter<string>();
  @Output() newCameraRequiresPoeChange = new EventEmitter<boolean>();
  @Output() newCameraPoeDrawWattsChange = new EventEmitter<number>();

  @Output() toggleWirelessApList = new EventEmitter<void>();
  @Output() openWirelessApBulk = new EventEmitter<void>();
  @Output() newWirelessApNameChange = new EventEmitter<string>();
  @Output() newWirelessApDescriptionChange = new EventEmitter<string>();
  @Output() newWirelessApRequiresPoeChange = new EventEmitter<boolean>();
  @Output() newWirelessApPoeDrawWattsChange = new EventEmitter<number>();

  @Output() toggleEthernetList = new EventEmitter<void>();
  @Output() openEthernetBulk = new EventEmitter<void>();
  @Output() newEthernetJackNameChange = new EventEmitter<string>();
  @Output() newEthernetJackDescriptionChange = new EventEmitter<string>();

  templatesForCategory(category: TemplateCategory): EquipmentTemplate[] {
    return this.templates.filter((template) => template.category === category);
  }

  trackByRackUnits(_index: number, option: RackOption): number {
    return option.units;
  }

  trackByCategory(_index: number, category: TemplateCategory): TemplateCategory {
    return category;
  }

  trackByTemplateId(_index: number, template: EquipmentTemplate): string {
    return template.id;
  }

  selectTab(tab: BuilderTab): void {
    this.activeTab = tab;
  }

  isTabActive(tab: BuilderTab): boolean {
    return this.activeTab === tab;
  }
}
