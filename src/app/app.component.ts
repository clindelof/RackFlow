import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { DesignBuilderPanelComponent } from './components/layout/design-builder-panel/design-builder-panel.component';
import { HeaderControlsComponent } from './components/layout/header-controls/header-controls.component';
import { RackPreviewComponent } from './components/layout/rack-preview/rack-preview.component';
import { SelectedItemsPanelComponent } from './components/layout/selected-items-panel/selected-items-panel.component';
import { BulkEndpointModalComponent } from './components/modals/bulk-endpoint-modal.component';
import { ItemDetailsModalComponent } from './components/modals/item-details-modal.component';
import { NetworkVisualModalComponent } from './components/modals/network-visual-modal.component';
import { RackLayoutService } from './services/rack-layout.service';
import { PortLinkCodecService } from './services/port-link-codec.service';
import { TopologyTraversalService } from './services/topology-traversal.service';
import { NetworkMapService } from './services/network-map.service';
import { PortAssignmentService } from './services/port-assignment.service';
import { PortPresenterService } from './services/port-presenter.service';
import { BulkEndpointFacadeService } from './services/bulk-endpoint-facade.service';
import { BulkEndpointUiStateService } from './services/bulk-endpoint-ui-state.service';
import { BulkEndpointOptionsService } from './services/bulk-endpoint-options.service';
import { ExternalEndpointService } from './services/external-endpoint.service';
import { EndpointFacadeService } from './services/endpoint-facade.service';
import { ItemModalFacadeService } from './services/item-modal-facade.service';
import { RackDesignStoreService } from './services/rack-design-store.service';
import { RackLayoutFacadeService } from './services/rack-layout-facade.service';
import { RackItemFacadeService } from './services/rack-item-facade.service';
import { AppliedConfigurationResult, RackPersistenceService } from './services/rack-persistence.service';
import { ScopeFacadeService } from './services/scope-facade.service';
import { TopologyCacheService } from './services/topology-cache.service';
import { TopologyPrintService } from './services/topology-print.service';
import { ViewModelAdapterService } from './services/view-model-adapter.service';
import { DesignApiService } from './services/design-api.service';
import { CATEGORY_LABELS, CATEGORY_ORDER, EQUIPMENT_TEMPLATES, EXTERNAL_TYPE_LABELS, RACK_OPTIONS } from './data/rack-template.data';
import { EquipmentTemplate, ExternalEndpointType, RackOption, TemplateCategory } from './models/rack-template.models';
import {
  LinkableEndpoint,
  PlacedItem,
  PortSide,
  SwitchRole
} from './models/design.models';
import {
  BulkDraftStateMap,
  BulkKind,
  CameraBulkConnectionOption,
  CameraBulkDraft,
  EthernetBulkDraft,
  ExternalEndpoint,
  WirelessApBulkDraft
} from './models/endpoint.models';
import { BranchKind, NetworkMapData, PoeCameraPathDetail } from './models/network.models';
import { ToastKind, ToastMessage } from './models/ui.models';
import { PersistedRackConfiguration, PlannedRackConfiguration, PlannedRoom } from './models/persistence.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    DesignBuilderPanelComponent,
    HeaderControlsComponent,
    RackPreviewComponent,
    SelectedItemsPanelComponent,
    BulkEndpointModalComponent,
    ItemDetailsModalComponent,
    NetworkVisualModalComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly roomTypeLabels: Record<string, string> = {
    'telecom-room': 'Telecom Room',
    mdf: 'Main Distribution Frame (MDF)',
    idf: 'Intermediate Distribution Frame (IDF)',
    'server-room': 'Server Room',
    'data-hall': 'Data Hall',
    hallway: 'Hallway',
    office: 'Office',
    'conference-room': 'Conference Room',
    lobby: 'Lobby',
    classroom: 'Classroom',
    'storage-room': 'Storage Room'
  };

  private readonly rackLayout = inject(RackLayoutService);
  private readonly portLinkCodec = inject(PortLinkCodecService);
  private readonly topologyTraversal = inject(TopologyTraversalService);
  private readonly networkMapService = inject(NetworkMapService);
  private readonly portAssignmentService = inject(PortAssignmentService);
  private readonly portPresenterService = inject(PortPresenterService);
  private readonly bulkEndpointFacadeService = inject(BulkEndpointFacadeService);
  private readonly bulkEndpointUiStateService = inject(BulkEndpointUiStateService);
  private readonly bulkEndpointOptionsService = inject(BulkEndpointOptionsService);
  private readonly externalEndpointService = inject(ExternalEndpointService);
  private readonly endpointFacadeService = inject(EndpointFacadeService);
  private readonly itemModalFacadeService = inject(ItemModalFacadeService);
  private readonly rackDesignStore = inject(RackDesignStoreService);
  private readonly rackLayoutFacadeService = inject(RackLayoutFacadeService);
  private readonly rackItemFacadeService = inject(RackItemFacadeService);
  private readonly rackPersistenceService = inject(RackPersistenceService);
  private readonly scopeFacade = inject(ScopeFacadeService);
  private readonly topologyCacheService = inject(TopologyCacheService);
  private readonly topologyPrintService = inject(TopologyPrintService);
  private readonly viewModelAdapterService = inject(ViewModelAdapterService);
  private readonly designApi = inject(DesignApiService);
  readonly title = 'RackFlow';
  plannedRooms: PlannedRoom[] = [];
  plannedRacks: PlannedRackConfiguration[] = [];
  activeRoomId: string | null = null;
  activeRackId: string | null = null;
  private nextPlannedRoomNumber = 1;
  private nextPlannedRackNumber = 1;
  get authState(): 'checking' | 'authorized' | 'redirecting' {
    return this.scopeFacade.authState;
  }
  get isAdminUser(): boolean {
    return this.scopeFacade.isAdminUser;
  }
  get currentOrganization() {
    return this.scopeFacade.currentOrganization;
  }
  get authorizedClients() {
    return this.scopeFacade.authorizedClients;
  }
  get authorizedProjects() {
    return this.scopeFacade.authorizedProjects;
  }
  get activePlannedRoom(): PlannedRoom | null {
    return this.plannedRooms.find((room) => room.id === this.activeRoomId) ?? null;
  }
  get racksForActiveRoom(): PlannedRackConfiguration[] {
    return this.plannedRacks.filter((rack) => rack.roomId === this.activeRoomId);
  }
  get activePlannedRack(): PlannedRackConfiguration | null {
    return this.plannedRacks.find((rack) => rack.id === this.activeRackId) ?? null;
  }
  get activeRoomEndpointCount(): number {
    return this.activePlannedRoom?.externalEndpoints.length ?? 0;
  }
  get activeRoomRackCount(): number {
    return this.racksForActiveRoom.length;
  }
  get activeRoomTypeLabel(): string {
    return this.getRoomTypeLabel(this.activePlannedRoom?.roomType);
  }
  get totalPlannedRoomCount(): number {
    return this.plannedRooms.length;
  }
  get totalPlannedRackCount(): number {
    return this.plannedRacks.length;
  }
  get totalRoomEndpointCount(): number {
    return this.getAllExternalEndpoints().length;
  }
  get totalPlacedHardwareCount(): number {
    return this.placedItems.length;
  }
  get hasTopologyData(): boolean {
    const networkMap = this.selectedItemsVm.getNetworkMapData();
    return networkMap.trunks.length > 0 || networkMap.branches.length > 0;
  }
  get nextWorkflowTitle(): string {
    if (this.totalPlannedRoomCount === 0) {
      return 'Add the first room';
    }
    if (this.totalPlannedRackCount === 0) {
      return 'Add a rack to the active room';
    }
    if (this.totalPlacedHardwareCount === 0) {
      return 'Place core hardware in the rack';
    }
    if (this.totalRoomEndpointCount === 0) {
      return 'Add room endpoints';
    }
    if (!this.hasTopologyData) {
      return 'Connect the topology';
    }
    return 'Review and save the design';
  }
  get nextWorkflowDetail(): string {
    if (this.totalPlannedRoomCount === 0) {
      return 'Start with a room so the design has a real physical location.';
    }
    if (this.totalPlannedRackCount === 0) {
      return 'Define at least one rack before placing equipment or tracing connections.';
    }
    if (this.totalPlacedHardwareCount === 0) {
      return 'Select a template, choose a rack unit, and place the first device.';
    }
    if (this.totalRoomEndpointCount === 0) {
      return 'Add cameras, wireless APs, or ethernet jacks so the room has endpoints to serve.';
    }
    if (!this.hasTopologyData) {
      return 'Assign links between ports and endpoints to generate a visual network path.';
    }
    return 'The design has physical layout and topology data. Review the output, then save the current version.';
  }
  get selectedClientId(): string | null {
    return this.scopeFacade.selectedClientId;
  }
  get selectedProjectId(): string | null {
    return this.scopeFacade.selectedProjectId;
  }
  get isLoadingClients(): boolean {
    return this.scopeFacade.isLoadingClients;
  }
  get isLoadingProjects(): boolean {
    return this.scopeFacade.isLoadingProjects;
  }
  get isSavingNetworkDesign(): boolean {
    return this.scopeFacade.isSavingNetworkDesign;
  }
  get permissionLoadError(): string | null {
    return this.scopeFacade.permissionLoadError;
  }
  get currentLayout() {
    return this.scopeFacade.currentLayout;
  }

  getRoomTypeLabel(roomType: string | null | undefined): string {
    if (!roomType) {
      return this.roomTypeLabels['telecom-room'];
    }
    return this.roomTypeLabels[roomType] ?? roomType.replace(/-/g, ' ');
  }
  readonly rackOptions: RackOption[] = RACK_OPTIONS;
  readonly categoryOrder: TemplateCategory[] = CATEGORY_ORDER;
  readonly categoryLabels: Record<TemplateCategory, string> = CATEGORY_LABELS;
  readonly externalTypeLabels: Record<ExternalEndpointType, string> = EXTERNAL_TYPE_LABELS;
  equipmentTemplates: EquipmentTemplate[] = [...EQUIPMENT_TEMPLATES];
  readonly templateCategories: TemplateCategory[] = ['switch', 'patch-panel', 'firewall', 'ups', 'server'];
  workspaceTab: 'canvas' | 'build' | 'review' = 'canvas';
  isTemplateManagerOpen = false;
  isTemplateManagerSaving = false;
  adminTemplateRows: EquipmentTemplate[] = [...EQUIPMENT_TEMPLATES].map((template) => this.cloneTemplate(template));
  adminTemplateDraft: EquipmentTemplate = this.createEmptyTemplateDraft();
  templateFilterCategory: 'all' | TemplateCategory = 'all';
  templateSortField: 'heightU' | 'ports' | 'poeBudgetW' | null = null;
  templateSortDirection: 'asc' | 'desc' = 'asc';

  get visibleAdminTemplateRows(): EquipmentTemplate[] {
    const filtered = this.adminTemplateRows.filter((template) => {
      if (this.templateFilterCategory !== 'all' && template.category !== this.templateFilterCategory) {
        return false;
      }
      return true;
    });

    if (!this.templateSortField) {
      return filtered;
    }

    const direction = this.templateSortDirection === 'asc' ? 1 : -1;
    return [...filtered].sort((left, right) => {
      switch (this.templateSortField) {
        case 'heightU':
          return direction * (left.heightU - right.heightU);
        case 'ports':
          return direction * ((left.ports ?? 0) - (right.ports ?? 0));
        case 'poeBudgetW':
          return direction * ((left.poeBudgetW ?? 0) - (right.poeBudgetW ?? 0));
        default:
          return 0;
      }
    });
  }

  get selectedRackUnits(): RackOption['units'] {
    return this.rackDesignStore.selectedRackUnits as RackOption['units'];
  }
  set selectedRackUnits(value: RackOption['units']) {
    this.rackDesignStore.selectedRackUnits = value;
  }

  get selectedUnit(): number {
    return this.rackDesignStore.selectedUnit;
  }
  set selectedUnit(value: number) {
    this.rackDesignStore.selectedUnit = value;
  }

  get selectedTemplateId(): string | null {
    return this.rackDesignStore.selectedTemplateId;
  }
  set selectedTemplateId(value: string | null) {
    this.rackDesignStore.selectedTemplateId = value;
  }

  get pendingComponentName(): string {
    return this.rackDesignStore.pendingComponentName;
  }
  set pendingComponentName(value: string) {
    this.rackDesignStore.pendingComponentName = value;
  }

  get pendingComponentDescription(): string {
    return this.rackDesignStore.pendingComponentDescription;
  }
  set pendingComponentDescription(value: string) {
    this.rackDesignStore.pendingComponentDescription = value;
  }

  get collapsedCategories(): Record<TemplateCategory, boolean> {
    return this.rackDesignStore.collapsedCategories as Record<TemplateCategory, boolean>;
  }
  set collapsedCategories(value: Record<TemplateCategory, boolean>) {
    this.rackDesignStore.collapsedCategories = value;
  }

  get collapsedItemForms(): Record<number, boolean> {
    return this.rackDesignStore.collapsedItemForms;
  }
  set collapsedItemForms(value: Record<number, boolean>) {
    this.rackDesignStore.collapsedItemForms = value;
  }

  get placedItems(): PlacedItem[] {
    return this.rackDesignStore.placedItems;
  }
  set placedItems(value: PlacedItem[]) {
    this.rackDesignStore.placedItems = value;
  }

  get externalEndpoints(): ExternalEndpoint[] {
    return this.rackDesignStore.externalEndpoints;
  }
  set externalEndpoints(value: ExternalEndpoint[]) {
    this.rackDesignStore.externalEndpoints = value;
  }
  newCameraName = '';
  newCameraDescription = '';
  newCameraRequiresPoe = true;
  newCameraPoeDrawWatts = 12;
  newWirelessApName = '';
  newWirelessApDescription = '';
  newWirelessApRequiresPoe = true;
  newWirelessApPoeDrawWatts = 15;
  private bulkDraftStateByKind: BulkDraftStateMap = {
    camera: { isOpen: false, drafts: [], error: '', nextDraftId: 1 },
    'wireless-ap': { isOpen: false, drafts: [], error: '', nextDraftId: 1 },
    'ethernet-jack': { isOpen: false, drafts: [], error: '', nextDraftId: 1 }
  };
  get cameraListCollapsed(): boolean {
    return this.rackDesignStore.cameraListCollapsed;
  }
  set cameraListCollapsed(value: boolean) {
    this.rackDesignStore.cameraListCollapsed = value;
  }
  get isCameraBulkModalOpen(): boolean {
    return this.bulkDraftStateByKind.camera.isOpen;
  }
  get cameraBulkDrafts(): CameraBulkDraft[] {
    return this.bulkDraftStateByKind.camera.drafts;
  }
  get cameraBulkError(): string {
    return this.bulkDraftStateByKind.camera.error;
  }
  get wirelessApListCollapsed(): boolean {
    return this.rackDesignStore.wirelessApListCollapsed;
  }
  set wirelessApListCollapsed(value: boolean) {
    this.rackDesignStore.wirelessApListCollapsed = value;
  }
  get isWirelessApBulkModalOpen(): boolean {
    return this.bulkDraftStateByKind['wireless-ap'].isOpen;
  }
  get wirelessApBulkDrafts(): WirelessApBulkDraft[] {
    return this.bulkDraftStateByKind['wireless-ap'].drafts;
  }
  get wirelessApBulkError(): string {
    return this.bulkDraftStateByKind['wireless-ap'].error;
  }
  get ethernetListCollapsed(): boolean {
    return this.rackDesignStore.ethernetListCollapsed;
  }
  set ethernetListCollapsed(value: boolean) {
    this.rackDesignStore.ethernetListCollapsed = value;
  }
  get isEthernetBulkModalOpen(): boolean {
    return this.bulkDraftStateByKind['ethernet-jack'].isOpen;
  }
  get ethernetBulkDrafts(): EthernetBulkDraft[] {
    return this.bulkDraftStateByKind['ethernet-jack'].drafts;
  }
  get ethernetBulkError(): string {
    return this.bulkDraftStateByKind['ethernet-jack'].error;
  }
  get selectedModalItemId(): number | null {
    return this.rackDesignStore.selectedModalItemId;
  }
  set selectedModalItemId(value: number | null) {
    this.rackDesignStore.selectedModalItemId = value;
  }
  get modalPendingItemId(): number | null {
    return this.rackDesignStore.modalPendingItemId;
  }
  set modalPendingItemId(value: number | null) {
    this.rackDesignStore.modalPendingItemId = value;
  }
  get movingItemId(): number | null {
    return this.rackDesignStore.movingItemId;
  }
  set movingItemId(value: number | null) {
    this.rackDesignStore.movingItemId = value;
  }
  get draggedItemId(): number | null {
    return this.rackDesignStore.draggedItemId;
  }
  set draggedItemId(value: number | null) {
    this.rackDesignStore.draggedItemId = value;
  }
  get draggedTemplateId(): string | null {
    return this.rackDesignStore.draggedTemplateId;
  }
  set draggedTemplateId(value: string | null) {
    this.rackDesignStore.draggedTemplateId = value;
  }
  get dragOverUnit(): number | null {
    return this.rackDesignStore.dragOverUnit;
  }
  set dragOverUnit(value: number | null) {
    this.rackDesignStore.dragOverUnit = value;
  }
  newEthernetJackName = '';
  newEthernetJackDescription = '';
  showNetworkMapVisual = false;
  isModalLoading = false;
  toasts: ToastMessage[] = [];
  private readonly storageKey = 'rackflow.public.configuration.v1';
  private readonly itemDragType = 'application/x-rack-item-id';
  private readonly templateDragType = 'application/x-rack-template-id';
  private readonly toastDurationMs = 3200;
  private readonly toastTimers = new Map<number, ReturnType<typeof setTimeout>>();
  portOptionsVersion = 0;
  private get nextPlacedItemId(): number {
    return this.rackDesignStore.nextPlacedItemId;
  }
  private set nextPlacedItemId(value: number) {
    this.rackDesignStore.nextPlacedItemId = value;
  }

  private get nextExternalEndpointId(): number {
    return this.rackDesignStore.nextExternalEndpointId;
  }
  private set nextExternalEndpointId(value: number) {
    this.rackDesignStore.nextExternalEndpointId = value;
  }
  private nextToastId = 1;
  readonly rackPreviewVm = this.viewModelAdapterService.createRackPreviewViewModel({
    unitIsOccupied: (unit) => this.unitIsOccupied(unit),
    itemStartsAtUnit: (unit) => this.itemStartsAtUnit(unit),
    itemEndsAtUnit: (unit) => this.itemEndsAtUnit(unit),
    shouldShowUnitLabel: (unit) => this.shouldShowUnitLabel(unit),
    getPlacementLabel: (item) => this.getPlacementLabel(item)
  });
  readonly designBuilderVm = this.viewModelAdapterService.createDesignBuilderViewModel({
    isCategoryCollapsed: (category) => this.isCategoryCollapsed(category),
    getConnectionDisplay: (endpointId) => this.getExternalEndpointConnectionDisplayById(endpointId)
  });
  readonly selectedItemsVm = this.viewModelAdapterService.createSelectedItemsViewModel({
    getNetworkMapData: () => this.getNetworkMapData(),
    trackByPlacedItemId: (index, item) => this.trackByPlacedItemId(index, item),
    isMovingItem: (itemId) => this.isMovingItem(itemId),
    hasPortTracking: (item) => this.hasPortTracking(item),
    getAssignedPortCount: (item) => this.getAssignedPortCount(item),
    getAssignablePortCapacity: (item) => this.getAssignablePortCapacity(item),
    isPoeSwitch: (item) => this.isPoeSwitch(item),
    getPoeUsed: (item) => this.getPoeUsed(item),
    getPoeBudget: (item) => this.getPoeBudget(item),
    getPoeRemaining: (item) => this.getPoeRemaining(item),
    isPoeOverBudget: (item) => this.isPoeOverBudget(item),
    getPlacementLabel: (item) => this.getPlacementLabel(item),
    getPlacementDescription: (item) => this.getPlacementDescription(item)
  });
  readonly itemDetailsVm = this.viewModelAdapterService.createItemDetailsModalViewModel({
    isSwitchItem: (item) => this.getTemplateById(item.templateId)?.category === 'switch',
    getPlacementLabel: (item) => this.getPlacementLabel(item),
    getModalItemRackSpan: (item) => this.getModalItemRackSpan(item),
    getTemplateCategoryLabel: (item) => this.getTemplateCategoryLabel(item),
    hasPortTracking: (item) => this.hasPortTracking(item),
    getAssignedPortCount: (item) => this.getAssignedPortCount(item),
    getAssignablePortCapacity: (item) => this.getAssignablePortCapacity(item),
    isPoeSwitch: (item) => this.isPoeSwitch(item),
    getPoeUsed: (item) => this.getPoeUsed(item),
    getPoeBudget: (item) => this.getPoeBudget(item),
    getReplacementTemplates: (item) => this.getReplacementTemplates(item),
    getPortNumbers: (item) => this.getPortNumbers(item),
    trackByTemplateId: (index, template) => this.trackByTemplateId(index, template),
    trackByPortNumber: (index, portNumber) => this.trackByPortNumber(index, portNumber),
    trackByEndpointValue: (index, endpoint) => this.trackByEndpointValue(index, endpoint),
    isPatchPanel: (item) => this.isPatchPanel(item),
    getPortSidesForItem: (item) => this.getPortSidesForItem(item),
    getPortSideLabel: (side) => this.getPortSideLabel(side),
    getPortLinkValue: (item, portNumber, side) => this.getPortLinkValue(item, portNumber, side),
    getLinkableEndpoints: (itemId, portNumber, side) => this.getLinkableEndpoints(itemId, portNumber, side),
    updateItemName: (itemId, value) => this.updateItemName(itemId, value),
    updateItemDescription: (itemId, value) => this.updateItemDescription(itemId, value),
    updateItemSwitchRole: (itemId, value) => this.updateItemSwitchRole(itemId, value),
    replaceItemTemplate: (itemId, nextTemplateId) => this.replaceItemTemplate(itemId, nextTemplateId),
    updatePortLink: (itemId, portNumber, endpointValue, side) => this.updatePortLink(itemId, portNumber, endpointValue, side)
  });
  readonly getExternalEndpointConnectionDisplayById = (endpointId: number): string => {
    const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === endpointId);
    return endpoint ? this.getExternalEndpointConnectionDisplay(endpoint) : 'Not Connected';
  };
  readonly bulkConnectionOptionsGetter = this.viewModelAdapterService.createBulkConnectionOptionsGetter((endpointId) =>
    this.getBulkConnectionOptions(endpointId)
  );

  ngOnInit(): void {
    void this.initializeApp();
  }

  ngOnDestroy(): void {
    this.persistState(true);
    for (const timer of this.toastTimers.values()) {
      clearTimeout(timer);
    }
    this.toastTimers.clear();
    this.itemModalFacadeService.dispose();
  }

  private async initializeApp(): Promise<void> {
    await this.scopeFacade.initializeApp(this.getScopeFacadeCallbacks());
    await this.loadTemplateCatalog();
  }

  toggleTemplateManager(): void {
    this.isTemplateManagerOpen = !this.isTemplateManagerOpen;
  }

  async createTemplateDefinition(): Promise<void> {
    const normalized = this.normalizeTemplate(this.adminTemplateDraft);
    if (!normalized) {
      this.pushToast('Template id, name, category, and height are required.', 'warning');
      return;
    }
    const validationError = this.getTemplateValidationError(normalized);
    if (validationError) {
      this.pushToast(validationError, 'warning');
      return;
    }
    await this.saveTemplateDefinition(normalized, true);
  }

  async updateTemplateDefinition(template: EquipmentTemplate): Promise<void> {
    const normalized = this.normalizeTemplate(template);
    if (!normalized) {
      this.pushToast('Template id, name, category, and height are required.', 'warning');
      return;
    }
    const validationError = this.getTemplateValidationError(normalized);
    if (validationError) {
      this.pushToast(validationError, 'warning');
      return;
    }
    await this.saveTemplateDefinition(normalized, false);
  }

  async removeTemplateDefinition(templateId: string): Promise<void> {
    const normalizedId = templateId.trim().toLowerCase();
    if (!normalizedId) {
      return;
    }
    if (!window.confirm(`Delete template "${normalizedId}"?`)) {
      return;
    }
    this.isTemplateManagerSaving = true;
    try {
      await this.designApi.deleteAdminTemplate(normalizedId);
      await this.loadTemplateCatalog();
      this.pushToast('Template deleted.', 'success');
    } catch {
      this.pushToast('Unable to delete template.', 'error');
    } finally {
      this.isTemplateManagerSaving = false;
    }
  }

  async onClientSelectionChange(rawClientId: string | number | null): Promise<void> {
    await this.scopeFacade.onScopeSelectionChange(rawClientId, this.getScopeFacadeCallbacks());
  }

  private createDefaultPlannedRoom(): PlannedRoom {
    const id = `room-${this.nextPlannedRoomNumber++}`;
    return {
      id,
      name: `Room ${this.nextPlannedRoomNumber - 1}`,
      roomType: 'telecom-room',
      notes: '',
      externalEndpoints: [],
      nextExternalEndpointId: 1,
      cameraListCollapsed: true,
      wirelessApListCollapsed: true,
      ethernetListCollapsed: true,
    };
  }

  private createDefaultPlannedRack(roomId: string): PlannedRackConfiguration {
    const id = `rack-${this.nextPlannedRackNumber++}`;
    return {
      id,
      roomId,
      name: `Rack ${this.nextPlannedRackNumber - 1}`,
      rackType: 'cabinet',
      selectedRackUnits: 24,
      selectedUnit: 24,
      collapsedItemForms: {},
      placedItems: [],
    };
  }

  private snapshotActiveRackState(): void {
    const activeRoom = this.activePlannedRoom;
    const activeRack = this.activePlannedRack;
    if (activeRoom) {
      activeRoom.externalEndpoints = [...this.externalEndpoints];
      activeRoom.nextExternalEndpointId = this.nextExternalEndpointId;
      activeRoom.cameraListCollapsed = this.cameraListCollapsed;
      activeRoom.wirelessApListCollapsed = this.wirelessApListCollapsed;
      activeRoom.ethernetListCollapsed = this.ethernetListCollapsed;
    }
    if (!activeRack) {
      return;
    }
    activeRack.selectedRackUnits = this.selectedRackUnits;
    activeRack.selectedUnit = this.selectedUnit;
    activeRack.collapsedItemForms = { ...this.collapsedItemForms };
    activeRack.placedItems = [...this.placedItems];
  }

  private loadActiveRackState(): void {
    const activeRoom = this.activePlannedRoom;
    const activeRack = this.activePlannedRack;
    if (activeRoom) {
      this.externalEndpoints = [...activeRoom.externalEndpoints];
      this.nextExternalEndpointId = Math.max(1, ...this.plannedRooms.map((room) => room.nextExternalEndpointId || 1));
      this.cameraListCollapsed = activeRoom.cameraListCollapsed ?? true;
      this.wirelessApListCollapsed = activeRoom.wirelessApListCollapsed ?? true;
      this.ethernetListCollapsed = activeRoom.ethernetListCollapsed ?? true;
    } else {
      this.externalEndpoints = [];
      this.nextExternalEndpointId = 1;
      this.cameraListCollapsed = true;
      this.wirelessApListCollapsed = true;
      this.ethernetListCollapsed = true;
    }

    if (!activeRack) {
      this.collapsedItemForms = {};
      this.placedItems = [];
      this.selectedRackUnits = this.rackOptions[0]?.units ?? 24;
      this.selectedUnit = this.selectedRackUnits;
      this.closeItemModal();
      this.movingItemId = null;
      this.draggedItemId = null;
      this.draggedTemplateId = null;
      this.dragOverUnit = null;
      this.invalidateTopologyCaches();
      return;
    }
    this.selectedRackUnits = activeRack.selectedRackUnits;
    this.selectedUnit = activeRack.selectedUnit;
    this.collapsedItemForms = { ...activeRack.collapsedItemForms };
    this.placedItems = [...activeRack.placedItems];
    this.closeItemModal();
    this.movingItemId = null;
    this.draggedItemId = null;
    this.draggedTemplateId = null;
    this.dragOverUnit = null;
    this.invalidateTopologyCaches();
  }

  private getAllPlacedItems(): PlacedItem[] {
    this.snapshotActiveRackState();
    return this.plannedRacks.flatMap((rack) => rack.placedItems);
  }

  private getAllExternalEndpoints(): ExternalEndpoint[] {
    this.snapshotActiveRackState();
    return this.plannedRooms.flatMap((room) => room.externalEndpoints);
  }

  private applyTopologyState(nextPlacedItems: PlacedItem[], nextExternalEndpoints: ExternalEndpoint[]): void {
    const itemsById = new Map(nextPlacedItems.map((item) => [item.id, item]));
    const endpointsById = new Map(nextExternalEndpoints.map((endpoint) => [endpoint.id, endpoint]));
    this.plannedRacks = this.plannedRacks.map((rack) => ({
      ...rack,
      placedItems: rack.placedItems
        .map((item) => itemsById.get(item.id))
        .filter((item): item is PlacedItem => !!item),
    }));
    this.plannedRooms = this.plannedRooms.map((room) => ({
      ...room,
      externalEndpoints: room.externalEndpoints
        .map((endpoint) => endpointsById.get(endpoint.id))
        .filter((endpoint): endpoint is ExternalEndpoint => !!endpoint),
      nextExternalEndpointId: Math.max(room.nextExternalEndpointId || 1, ...nextExternalEndpoints.map((endpoint) => endpoint.id + 1), 1),
    }));
    this.loadActiveRackState();
  }

  private clearCurrentDesignState(): void {
    const defaultRoom = this.createDefaultPlannedRoom();
    this.plannedRooms = [defaultRoom];
    this.plannedRacks = [];
    this.activeRoomId = defaultRoom.id;
    this.activeRackId = null;
    this.selectedRackUnits = this.rackOptions[0]?.units ?? 24;
    this.selectedUnit = this.selectedRackUnits;
    this.selectedTemplateId = null;
    this.pendingComponentName = '';
    this.pendingComponentDescription = '';
    this.collapsedItemForms = {};
    this.placedItems = [];
    this.externalEndpoints = [];
    this.nextPlacedItemId = 1;
    this.nextExternalEndpointId = 1;
    this.closeItemModal();
    this.movingItemId = null;
    this.draggedItemId = null;
    this.draggedTemplateId = null;
    this.dragOverUnit = null;
    this.invalidateTopologyCaches();
    this.persistState(true);
  }

  async onProjectSelectionChange(rawProjectId: string | number | null): Promise<void> {
    await this.scopeFacade.onProjectSelectionChange(rawProjectId, this.getScopeFacadeCallbacks());
  }

  async saveNetworkDesign(): Promise<void> {
    await this.scopeFacade.saveNetworkDesign(this.getScopeFacadeCallbacks());
  }

  async logout(): Promise<void> {
    await this.scopeFacade.logout();
  }

  loadSyntheticDemo(): void {
    const demo: PersistedRackConfiguration = {
      version: 2,
      selectedTemplateId: null,
      pendingComponentName: '',
      pendingComponentDescription: '',
      collapsedCategories: {
        switch: false, 'patch-panel': false, firewall: false, ups: false, server: false,
      },
      plannedRooms: [{
        id: 'room-demo', name: 'Main Telecom Room', roomType: 'mdf',
        notes: 'Synthetic portfolio sample.', nextExternalEndpointId: 4,
        cameraListCollapsed: false, wirelessApListCollapsed: false, ethernetListCollapsed: false,
        externalEndpoints: [
          { id: 1, type: 'camera', name: 'Lobby Camera', description: 'Synthetic PoE endpoint', requiresPoe: true, poeDrawWatts: 12, linkAssignment: 'LINK:2:1:primary' },
          { id: 2, type: 'wireless-ap', name: 'Office AP', description: 'Synthetic wireless endpoint', requiresPoe: true, poeDrawWatts: 18, linkAssignment: 'LINK:2:2:primary' },
          { id: 3, type: 'ethernet-jack', name: 'Conference Jack', description: 'Synthetic data outlet', requiresPoe: false, poeDrawWatts: 0, linkAssignment: 'LINK:1:3:front' },
        ],
      }],
      plannedRacks: [{
        id: 'rack-demo', roomId: 'room-demo', name: 'Primary Rack', rackType: 'cabinet',
        selectedRackUnits: 24, selectedUnit: 24, collapsedItemForms: {},
        placedItems: [
          { id: 1, templateId: 'pp-24-1u', startUnit: 24, customName: 'Patch Panel A', customDescription: 'Synthetic horizontal cabling', portAssignments: {}, patchPanelBackAssignments: {} },
          { id: 2, templateId: 'sw-24-poe-300', startUnit: 23, customName: 'Access Switch A', customDescription: 'Synthetic PoE access layer', switchRole: 'access', portAssignments: {}, patchPanelBackAssignments: {} },
          { id: 3, templateId: 'fw-branch', startUnit: 22, customName: 'Edge Firewall', customDescription: 'Synthetic security appliance', portAssignments: {}, patchPanelBackAssignments: {} },
          { id: 4, templateId: 'ups-2u', startUnit: 20, customName: 'Rack UPS', customDescription: 'Synthetic backup power', portAssignments: {}, patchPanelBackAssignments: {} },
        ],
      }],
      activeRoomId: 'room-demo', activeRackId: 'rack-demo',
      selectedRackUnits: 24, selectedUnit: 24, collapsedItemForms: {},
      placedItems: [], externalEndpoints: [], nextExternalEndpointId: 4,
      cameraListCollapsed: false, wirelessApListCollapsed: false, ethernetListCollapsed: false,
    };
    this.applyConfiguration(demo);
    this.persistState(true);
    this.pushToast('Loaded a synthetic rack design.', 'success');
  }

  exportDesign(): void {
    const blob = new Blob([JSON.stringify(this.buildPersistedNetworkDesign(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'rackflow-design.json';
    anchor.click();
    URL.revokeObjectURL(url);
    this.pushToast('Exported rackflow-design.json.', 'success');
  }

  async importDesign(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<PersistedRackConfiguration>;
      this.applyConfiguration(parsed);
      this.persistState(true);
      this.pushToast('Imported rack design.', 'success');
    } catch {
      this.pushToast('Unable to import that design file.', 'error');
    }
  }

  clearDesign(): void {
    if (!window.confirm('Clear the current browser-only rack design?')) return;
    this.clearCurrentDesignState();
    this.pushToast('Cleared the rack design.', 'success');
  }

  private getScopeFacadeCallbacks() {
    return {
      hydrateState: () => this.hydrateState(),
      clearCurrentDesignState: () => this.clearCurrentDesignState(),
      applyConfiguration: (config: Partial<PersistedRackConfiguration>) => this.applyConfiguration(config),
      persistState: (force = false) => this.persistState(force),
      pushToast: (message: string, kind: ToastKind) => this.pushToast(message, kind),
      buildPersistedConfiguration: () => this.buildPersistedNetworkDesign()
    };
  }

  private buildPersistedNetworkDesign(): PersistedRackConfiguration {
    this.snapshotActiveRackState();
    return this.rackPersistenceService.buildPersistedConfiguration({
      version: 2,
      selectedTemplateId: this.selectedTemplateId,
      pendingComponentName: this.pendingComponentName,
      pendingComponentDescription: this.pendingComponentDescription,
      collapsedCategories: this.collapsedCategories,
      plannedRooms: this.plannedRooms,
      plannedRacks: this.plannedRacks,
      activeRoomId: this.activeRoomId,
      activeRackId: this.activeRackId,
      selectedRackUnits: this.selectedRackUnits,
      selectedUnit: this.selectedUnit,
      collapsedItemForms: this.collapsedItemForms,
      placedItems: this.placedItems,
      externalEndpoints: this.externalEndpoints,
      nextExternalEndpointId: this.nextExternalEndpointId,
      cameraListCollapsed: this.cameraListCollapsed,
      wirelessApListCollapsed: this.wirelessApListCollapsed,
      ethernetListCollapsed: this.ethernetListCollapsed,
    }) as PersistedRackConfiguration;
  }

  selectRack(units: RackOption['units']): void {
    if (units === this.selectedRackUnits) {
      return;
    }

    const rearrangedItems = this.rearrangeItemsForRackSize(units);
    if (!rearrangedItems) {
      const message = `Cannot switch to ${units}U. Placed items do not fit in the selected rack size.`;
      this.pushToast(message, 'error');
      return;
    }

    this.selectedRackUnits = units;
    this.selectedUnit = Math.min(this.selectedUnit, units);
    this.placedItems = rearrangedItems;
    this.invalidateTopologyCaches();
    this.movingItemId = null;
    this.pushToast(`Rack changed to ${units}U. Existing items were rearranged to fit.`, 'success');
    this.persistState();
  }

  selectPlannedRoom(roomId: string): void {
    if (roomId === this.activeRoomId) {
      return;
    }
    this.snapshotActiveRackState();
    this.activeRoomId = roomId;
    const firstRack = this.racksForActiveRoom[0] ?? null;
    this.activeRackId = firstRack?.id ?? null;
    this.loadActiveRackState();
    this.persistState();
  }

  selectPlannedRack(rackId: string): void {
    if (rackId === this.activeRackId) {
      return;
    }
    this.snapshotActiveRackState();
    this.activeRackId = rackId;
    const rack = this.activePlannedRack;
    if (rack) {
      this.activeRoomId = rack.roomId;
      this.loadActiveRackState();
      this.persistState();
    }
  }

  addPlannedRoom(): void {
    this.snapshotActiveRackState();
    const room = this.createDefaultPlannedRoom();
    this.plannedRooms = [...this.plannedRooms, room];
    this.activeRoomId = room.id;
    this.activeRackId = null;
    this.loadActiveRackState();
    this.pushToast(`Added planned room ${room.name}.`, 'success');
    this.persistState();
  }

  addPlannedRack(): void {
    const roomId = this.activeRoomId ?? this.plannedRooms[0]?.id;
    if (!roomId) {
      return;
    }
    this.snapshotActiveRackState();
    const rack = this.createDefaultPlannedRack(roomId);
    this.plannedRacks = [...this.plannedRacks, rack];
    this.activeRackId = rack.id;
    this.loadActiveRackState();
    this.pushToast(`Added planned rack ${rack.name}.`, 'success');
    this.persistState();
  }

  removePlannedRoom(roomId: string): void {
    if (this.plannedRooms.length === 1) {
      this.pushToast('At least one room is required.', 'warning');
      return;
    }
    this.snapshotActiveRackState();
    this.plannedRooms = this.plannedRooms.filter((room) => room.id !== roomId);
    this.plannedRacks = this.plannedRacks.filter((rack) => rack.roomId !== roomId);
    const nextRoom = this.plannedRooms[0];
    this.activeRoomId = nextRoom.id;
    this.activeRackId = this.plannedRacks.find((rack) => rack.roomId === nextRoom.id)?.id ?? null;
    this.loadActiveRackState();
    this.persistState();
  }

  removePlannedRack(rackId: string): void {
    const rack = this.plannedRacks.find((candidate) => candidate.id === rackId);
    if (!rack) {
      return;
    }
    this.snapshotActiveRackState();
    this.plannedRacks = this.plannedRacks.filter((candidate) => candidate.id !== rackId);
    const nextRack = this.plannedRacks.find((candidate) => candidate.roomId === rack.roomId) ?? null;
    this.activeRoomId = rack.roomId;
    this.activeRackId = nextRack?.id ?? null;
    this.loadActiveRackState();
    this.persistState();
  }

  updatePlannedRoomName(roomId: string, value: string): void {
    this.plannedRooms = this.plannedRooms.map((room) => (room.id === roomId ? { ...room, name: value } : room));
    this.persistState();
  }

  updatePlannedRoomType(roomId: string, value: string): void {
    this.plannedRooms = this.plannedRooms.map((room) => (room.id === roomId ? { ...room, roomType: value } : room));
    this.persistState();
  }

  updatePlannedRackName(rackId: string, value: string): void {
    this.plannedRacks = this.plannedRacks.map((rack) => (rack.id === rackId ? { ...rack, name: value } : rack));
    this.persistState();
  }

  updatePlannedRackType(rackId: string, value: string): void {
    this.plannedRacks = this.plannedRacks.map((rack) => (rack.id === rackId ? { ...rack, rackType: value } : rack));
    this.persistState();
  }

  private async saveTemplateDefinition(template: EquipmentTemplate, resetDraft: boolean): Promise<void> {
    if (!this.isAdminUser) {
      this.pushToast('Template editing is unavailable.', 'warning');
      return;
    }
    this.isTemplateManagerSaving = true;
    try {
      await this.designApi.upsertAdminTemplate(template);
      await this.loadTemplateCatalog();
      if (resetDraft) {
        this.adminTemplateDraft = this.createEmptyTemplateDraft();
      }
      this.pushToast('Template saved.', 'success');
    } catch {
      this.pushToast('Unable to save template.', 'error');
    } finally {
      this.isTemplateManagerSaving = false;
    }
  }

  private async loadTemplateCatalog(): Promise<void> {
    try {
      const templates = await this.designApi.getTemplates();
      if (templates.length > 0) {
        this.equipmentTemplates = templates.map((template) => this.cloneTemplate(template));
        this.adminTemplateRows = templates.map((template) => this.cloneTemplate(template));
      }
    } catch {
      this.equipmentTemplates = [...EQUIPMENT_TEMPLATES];
      this.adminTemplateRows = [...EQUIPMENT_TEMPLATES].map((template) => this.cloneTemplate(template));
    }
    if (this.selectedTemplateId && !this.getTemplateById(this.selectedTemplateId)) {
      this.selectedTemplateId = null;
    }
  }

  private createEmptyTemplateDraft(): EquipmentTemplate {
    return {
      id: '',
      name: '',
      category: 'switch',
      heightU: 1,
      description: '',
      ports: 0,
      poeBudgetW: undefined,
      switchLayer: 2,
    };
  }

  private cloneTemplate(template: EquipmentTemplate): EquipmentTemplate {
    return {
      id: template.id,
      name: template.name,
      category: template.category,
      heightU: template.heightU,
      description: template.description,
      ports: template.ports,
      poeBudgetW: template.poeBudgetW,
      switchLayer: template.switchLayer,
      powerNote: template.powerNote,
    };
  }

  private normalizeTemplate(template: EquipmentTemplate): EquipmentTemplate | null {
    const id = template.id.trim().toLowerCase();
    const name = template.name.trim();
    const description = template.description.trim();
    const heightU = Number(template.heightU);
    const ports = Math.max(0, Number(template.ports ?? 0));
    const rawPoeBudget = template.poeBudgetW;
    const rawSwitchLayer = template.switchLayer;
    const poeBudget =
      rawPoeBudget === undefined || rawPoeBudget === null
          ? undefined
          : Math.max(0, Number(rawPoeBudget));
    const switchLayer =
      rawSwitchLayer === undefined || rawSwitchLayer === null
        ? undefined
        : Number(rawSwitchLayer);

    if (!id || !name || !template.category || !Number.isFinite(heightU) || heightU < 1) {
      return null;
    }

    return {
      id,
      name,
      category: template.category,
      heightU,
        description,
        ports: Number.isFinite(ports) ? ports : 0,
        poeBudgetW: poeBudget !== undefined && Number.isFinite(poeBudget) ? poeBudget : undefined,
        switchLayer: switchLayer === 2 || switchLayer === 3 ? switchLayer : undefined,
      };
    }

  private getTemplateValidationError(template: EquipmentTemplate): string | null {
    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(template.id)) {
      return 'Template id must use lowercase letters, numbers, and dashes.';
    }

    const ports = Number(template.ports ?? 0);
    const poe = template.poeBudgetW === undefined || template.poeBudgetW === null ? null : Number(template.poeBudgetW);

    if (template.category === 'ups') {
      if (ports !== 0) {
        return 'UPS templates must use 0 ports.';
      }
      if (poe !== null && poe !== 0) {
        return 'UPS templates cannot define PoE budget.';
      }
    }

    if (template.category === 'patch-panel') {
      if (ports <= 0) {
        return 'Patch panel templates must define at least 1 port.';
      }
      if (poe !== null && poe !== 0) {
        return 'Patch panel templates cannot define PoE budget.';
      }
    }

    if (template.category === 'firewall' || template.category === 'server') {
      if (ports <= 0) {
        return 'Firewall and server templates must define at least 1 port.';
      }
      if (poe !== null && poe !== 0) {
        return 'Only switch templates can define PoE budget.';
      }
    }

      if (template.category === 'switch' && ports <= 0) {
        return 'Switch templates must define at least 1 port.';
      }

      if (template.category === 'switch' && template.switchLayer !== 2 && template.switchLayer !== 3) {
        return 'Switch templates must define layer 2 or layer 3.';
      }

      return null;
    }

  selectUnit(unit: number): void {
    this.selectedUnit = unit;
    if (this.movingItemId !== null) {
      this.moveItemWithRearrange(this.movingItemId, unit);
      return;
    }
    const selectedItem = this.itemAtUnit(unit);
    if (selectedItem) {
      this.openItemModal(selectedItem.id);
    }
    this.persistState();
  }

  selectTemplate(templateId: string): void {
    this.selectedTemplateId = templateId;
    const template = this.getTemplateById(templateId);
    this.pendingComponentName = template?.name ?? '';
    this.pendingComponentDescription = template?.description ?? '';
    this.focusPlacementSetup();
    this.persistState();
  }

  templatesForCategory(category: TemplateCategory): EquipmentTemplate[] {
    return this.equipmentTemplates.filter((template) => template.category === category);
  }

  canFitAtSelectedUnit(template: EquipmentTemplate): boolean {
    return this.selectedUnit - template.heightU + 1 >= 1;
  }

  get selectedTemplate(): EquipmentTemplate | null {
    if (!this.selectedTemplateId) {
      return null;
    }
    return this.equipmentTemplates.find((template) => template.id === this.selectedTemplateId) ?? null;
  }

  get rackUnitNumbers(): number[] {
    return this.rackDesignStore.rackUnitNumbers();
  }

  get placedItemsByRackPosition(): PlacedItem[] {
    return this.rackDesignStore.placedItemsByRackPosition();
  }

  get selectedModalItem(): PlacedItem | null {
    return this.rackDesignStore.selectedModalItem();
  }

  get modalPendingItem(): PlacedItem | null {
    return this.rackDesignStore.modalPendingItem();
  }

  openItemModal(itemId: number): void {
    this.itemModalFacadeService.openItemModal({
      itemId,
      itemExists: this.placedItems.some((item) => item.id === itemId),
      setPendingItemId: (value) => {
        this.modalPendingItemId = value;
      },
      setIsLoading: (value) => {
        this.isModalLoading = value;
      },
      setSelectedItemId: (value) => {
        this.selectedModalItemId = value;
      }
    });
  }

  closeItemModal(): void {
    this.itemModalFacadeService.closeItemModal({
      setSelectedItemId: (value) => {
        this.selectedModalItemId = value;
      },
      setPendingItemId: (value) => {
        this.modalPendingItemId = value;
      },
      setIsLoading: (value) => {
        this.isModalLoading = value;
      }
    });
  }

  getModalItemRackSpan(item: PlacedItem): string {
    const template = this.getTemplateById(item.templateId);
    if (!template) {
      return `${item.startUnit}U`;
    }
    const endUnit = item.startUnit - template.heightU + 1;
    return template.heightU > 1 ? `${item.startUnit}U to ${endUnit}U` : `${item.startUnit}U`;
  }

  getTemplateCategoryLabel(item: PlacedItem): string {
    const category = this.getTemplateById(item.templateId)?.category;
    if (!category) {
      return 'Unknown';
    }
    return this.categoryLabels[category];
  }

  private focusPlacementSetup(): void {
    if (typeof document === 'undefined') {
      return;
    }
    requestAnimationFrame(() => {
      const setup = document.getElementById('placement-setup');
      if (setup) {
        setup.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      const nameField = document.getElementById('component-name') as HTMLInputElement | null;
      nameField?.focus();
      nameField?.select();
    });
  }

  shouldShowUnitLabel(unit: number): boolean {
    return unit === this.selectedRackUnits || unit === 1 || unit % 6 === 0;
  }

  getTemplateById(templateId: string): EquipmentTemplate | null {
    return this.equipmentTemplates.find((template) => template.id === templateId) ?? null;
  }

  getPlacementLabel(item: PlacedItem): string {
    const template = this.getTemplateById(item.templateId);
    if (!template) {
      return 'Unknown';
    }
    return `${item.customName} (${template.heightU}U)`;
  }

  getPlacementDescription(item: PlacedItem): string {
    return item.customDescription;
  }

  private getRackForItem(itemId: number): PlannedRackConfiguration | null {
    return this.plannedRacks.find((rack) => rack.placedItems.some((item) => item.id === itemId)) ?? null;
  }

  private getRoomForItem(itemId: number): PlannedRoom | null {
    const rack = this.getRackForItem(itemId);
    if (!rack) {
      return null;
    }
    return this.plannedRooms.find((room) => room.id === rack.roomId) ?? null;
  }

  private getRoomForEndpoint(endpointId: number): PlannedRoom | null {
    return this.plannedRooms.find((room) => room.externalEndpoints.some((endpoint) => endpoint.id === endpointId)) ?? null;
  }

  private getItemLocationSummary(itemId: number): string {
    const rack = this.getRackForItem(itemId);
    const room = this.getRoomForItem(itemId);
    if (room && rack) {
      return `${room.name} / ${rack.name}`;
    }
    if (rack) {
      return rack.name;
    }
    if (room) {
      return room.name;
    }
    return 'Unassigned';
  }

  private getItemRoomName(itemId: number): string {
    return this.getRoomForItem(itemId)?.name ?? 'Unassigned Room';
  }

  private getItemRackName(itemId: number): string {
    return this.getRackForItem(itemId)?.name ?? 'Unassigned Rack';
  }

  private getEndpointLocationSummary(endpointId: number): string {
    const room = this.getRoomForEndpoint(endpointId);
    return room?.name ?? 'Unassigned Room';
  }

  private getItemNetworkLabel(item: PlacedItem): string {
    return `${item.customName} [${this.getItemLocationSummary(item.id)}]`;
  }

  private getEndpointNetworkLabel(endpoint: ExternalEndpoint): string {
    return `${endpoint.name} (${this.externalTypeLabels[endpoint.type]}) [${this.getEndpointLocationSummary(endpoint.id)}]`;
  }

  getTotalPorts(item: PlacedItem): number {
    const template = this.getTemplateById(item.templateId);
    return template?.ports ?? 0;
  }

  isPatchPanel(item: PlacedItem): boolean {
    return this.getTemplateById(item.templateId)?.category === 'patch-panel';
  }

  hasPortTracking(item: PlacedItem): boolean {
    return this.getTotalPorts(item) > 0;
  }

  isPoeSwitch(item: PlacedItem): boolean {
    const template = this.getTemplateById(item.templateId);
    return (template?.poeBudgetW ?? 0) > 0;
  }

  getPoeBudget(item: PlacedItem): number {
    const template = this.getTemplateById(item.templateId);
    return template?.poeBudgetW ?? 0;
  }

  getPoeUsed(item: PlacedItem): number {
    if (!this.isPoeSwitch(item)) {
      return 0;
    }
    return this.topologyCacheService.getOrComputePoeUsage(item.id, () => {
      const connectedCameraIds = new Set<number>();
      for (let port = 1; port <= this.getTotalPorts(item); port += 1) {
        for (const cameraId of this.getConnectedPoeCameraIdsFromRackPort(item.id, port, 'primary')) {
          connectedCameraIds.add(cameraId);
        }
      }

        let used = 0;
        for (const endpointId of connectedCameraIds) {
          const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === endpointId);
          if (endpoint) {
            used += endpoint.poeDrawWatts;
          }
      }
      return used;
    });
  }

  getPoeRemaining(item: PlacedItem): number {
    return this.getPoeBudget(item) - this.getPoeUsed(item);
  }

  isPoeOverBudget(item: PlacedItem): boolean {
    return this.getPoeRemaining(item) < 0;
  }

  getPoeCameraPathDetails(item: PlacedItem): PoeCameraPathDetail[] {
    if (!this.isPoeSwitch(item)) {
      return [];
    }
    return this.topologyCacheService.getOrComputePoePaths(item.id, () => this.tracePoeCameraPaths(item.id));
  }

  getNetworkMapData(): NetworkMapData {
    return this.topologyCacheService.getOrComputeNetworkMap(() => this.buildNetworkMapData());
  }

  toggleNetworkMapVisual(): void {
    this.showNetworkMapVisual = !this.showNetworkMapVisual;
  }

  openNetworkMapVisual(): void {
    this.showNetworkMapVisual = true;
  }

  closeNetworkMapVisual(): void {
    this.showNetworkMapVisual = false;
  }

  printNetworkTopology(): void {
    const result = this.topologyPrintService.printNetworkTopology(this.getNetworkMapData());
    if (!result.ok && result.reason === 'popup_blocked') {
      this.pushToast('Unable to access popup window. Check popup settings and try again.', 'warning');
    }
  }

  getPortNumbers(item: PlacedItem): number[] {
    const total = this.getTotalPorts(item);
    return this.topologyCacheService.getPortNumbers(total);
  }

  getAssignedPortCount(item: PlacedItem): number {
    const total = this.getTotalPorts(item);
    if (total === 0) {
      return 0;
    }

    let used = 0;
    for (const side of this.getPortSidesForItem(item)) {
      for (let port = 1; port <= total; port += 1) {
        if (this.getPortAssignment(item, port, side).trim()) {
          used += 1;
        }
      }
    }
    return used;
  }

  getAssignablePortCapacity(item: PlacedItem): number {
    return this.getTotalPorts(item) * this.getPortSidesForItem(item).length;
  }

  getPortAssignment(item: PlacedItem, portNumber: number, side: PortSide = 'primary'): string {
    if (side === 'back') {
      return item.patchPanelBackAssignments[portNumber] ?? '';
    }
    return item.portAssignments[portNumber] ?? '';
  }

  getPortLinkValue(item: PlacedItem, portNumber: number, side: PortSide = 'primary'): string {
    const parsed = this.portLinkCodec.parseLinkAssignment(this.getPortAssignment(item, portNumber, side));
    const externalRoomId = parsed && parsed.targetType === 'external'
      ? (parsed.targetRoomId ?? this.getRoomForEndpoint(parsed.targetEndpointId)?.id ?? null)
      : null;
    return this.portPresenterService.getPortLinkValue({
      assignment: this.getPortAssignment(item, portNumber, side),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      encodeEndpointValueForExternal: (endpointId) => this.portLinkCodec.encodeEndpointValueForExternal(endpointId, externalRoomId),
      encodeEndpointValueForRack: (itemId, port, targetSide) => this.portLinkCodec.encodeEndpointValueForRack(itemId, port, targetSide)
    });
  }

  getPortConnectionDisplay(item: PlacedItem, portNumber: number, side: PortSide = 'primary'): string | null {
    return this.portPresenterService.getPortConnectionDisplay({
      assignment: this.getPortAssignment(item, portNumber, side),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      externalEndpoints: this.getAllExternalEndpoints(),
      placedItems: this.getAllPlacedItems()
    });
  }

  getLinkableEndpoints(sourceItemId: number, sourcePort: number, sourceSide: PortSide = 'primary'): LinkableEndpoint[] {
    const cacheKey = `${sourceItemId}:${sourcePort}:${sourceSide}`;
    return this.topologyCacheService.getOrComputeLinkableEndpoints(cacheKey, () => {
        return this.portPresenterService.buildLinkableEndpoints({
          sourceItemId,
          sourcePort,
          sourceSide,
          placedItems: this.getAllPlacedItems(),
          externalEndpoints: this.getAllExternalEndpoints(),
          externalTypeLabels: this.externalTypeLabels,
          getTotalPorts: (item) => this.getTotalPorts(item),
        getPortSidesForItem: (item) => this.getPortSidesForItem(item),
        getPortAssignment: (item, portNumber, targetSide) => this.getPortAssignment(item, portNumber, targetSide),
        parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
        encodeEndpointValueForExternal: (endpointId) =>
          this.portLinkCodec.encodeEndpointValueForExternal(endpointId, this.getRoomForEndpoint(endpointId)?.id ?? null),
        encodeEndpointValueForRack: (itemId, port, targetSide) => this.portLinkCodec.encodeEndpointValueForRack(itemId, port, targetSide)
      });
    });
  }

  updatePortLink(itemId: number, portNumber: number, endpointValue: string, sourceSide: PortSide = 'primary'): void {
    const action = this.endpointFacadeService.resolvePortLinkAction(endpointValue);
    if (action.kind === 'clear') {
      this.clearPortLink(itemId, portNumber, sourceSide);
      return;
    }
    if (action.kind === 'none') {
      return;
    }
    if (action.kind === 'connect-external') {
      this.connectPortToExternalEndpoint(itemId, portNumber, sourceSide, action.endpointId, action.roomId);
    } else {
      this.connectPorts(itemId, portNumber, sourceSide, action.itemId, action.port, action.side);
    }
    this.persistState();
  }

  getPortSidesForItem(item: PlacedItem): PortSide[] {
    return this.portPresenterService.getPortSidesForItem(this.isPatchPanel(item));
  }

  getPortSideLabel(side: PortSide): string {
    return this.portPresenterService.getPortSideLabel(side);
  }

  trackByPlacedItemId(_index: number, item: PlacedItem): number {
    return item.id;
  }

  trackByPortNumber(_index: number, portNumber: number): number {
    return portNumber;
  }

  trackByEndpointValue(_index: number, endpoint: LinkableEndpoint): string {
    return endpoint.value;
  }

  trackByTemplateId(_index: number, template: EquipmentTemplate): string {
    return template.id;
  }

  toggleTemplateSort(field: 'heightU' | 'ports' | 'poeBudgetW'): void {
    if (this.templateSortField !== field) {
      this.templateSortField = field;
      this.templateSortDirection = 'asc';
      return;
    }
    this.templateSortDirection = this.templateSortDirection === 'asc' ? 'desc' : 'asc';
  }

  getTemplateSortIndicator(field: 'heightU' | 'ports' | 'poeBudgetW'): string {
    if (this.templateSortField !== field) {
      return '';
    }
    return this.templateSortDirection === 'asc' ? '▲' : '▼';
  }

  trackByExternalEndpointId(_index: number, endpoint: ExternalEndpoint): number {
    return endpoint.id;
  }

  trackByToastId(_index: number, toast: ToastMessage): number {
    return toast.id;
  }

  toggleCameraListCollapsed(): void {
    this.cameraListCollapsed = !this.cameraListCollapsed;
    this.persistState();
  }

  toggleWirelessApListCollapsed(): void {
    this.wirelessApListCollapsed = !this.wirelessApListCollapsed;
    this.persistState();
  }

  toggleEthernetListCollapsed(): void {
    this.ethernetListCollapsed = !this.ethernetListCollapsed;
    this.persistState();
  }

  getExternalEndpointsByType(type: ExternalEndpointType): ExternalEndpoint[] {
    return this.externalEndpointService.getByType(this.externalEndpoints, type);
  }

  addExternalEndpoint(type: ExternalEndpointType): void {
    const result = this.endpointFacadeService.addExternalEndpoint({
      endpoints: this.externalEndpoints,
      type,
      nextExternalEndpointId: this.nextExternalEndpointId,
      nameInput:
        type === 'camera'
          ? this.newCameraName
          : type === 'wireless-ap'
            ? this.newWirelessApName
            : this.newEthernetJackName,
      descriptionInput:
        type === 'camera'
          ? this.newCameraDescription
          : type === 'wireless-ap'
            ? this.newWirelessApDescription
            : this.newEthernetJackDescription,
      requiresPoeInput: type === 'camera' ? this.newCameraRequiresPoe : type === 'wireless-ap' ? this.newWirelessApRequiresPoe : false,
      poeWattsInput: type === 'camera' ? this.newCameraPoeDrawWatts : type === 'wireless-ap' ? this.newWirelessApPoeDrawWatts : 0,
      typeLabel: this.externalTypeLabels[type],
      normalizePoeWatts: (value) => this.normalizePoeWatts(value)
    });
    this.externalEndpoints = result.endpoints;
    this.nextExternalEndpointId = result.nextExternalEndpointId;
    this.invalidateTopologyCaches();
    if (type === 'camera') {
      this.newCameraName = result.reset.name;
      this.newCameraDescription = result.reset.description;
      this.newCameraRequiresPoe = result.reset.requiresPoe;
      this.newCameraPoeDrawWatts = result.reset.poeDrawWatts;
    } else if (type === 'wireless-ap') {
      this.newWirelessApName = result.reset.name;
      this.newWirelessApDescription = result.reset.description;
      this.newWirelessApRequiresPoe = result.reset.requiresPoe;
      this.newWirelessApPoeDrawWatts = result.reset.poeDrawWatts;
    } else {
      this.newEthernetJackName = result.reset.name;
      this.newEthernetJackDescription = result.reset.description;
    }
    this.pushToast(result.message, 'success');
    this.persistState();
  }

  private getBulkState<K extends BulkKind>(kind: K): BulkDraftStateMap[K] {
    return this.bulkDraftStateByKind[kind];
  }

  private updateBulkState<K extends BulkKind>(
    kind: K,
    next: Partial<{
      isOpen: boolean;
      drafts: BulkDraftStateMap[K]['drafts'];
      error: string;
      nextDraftId: number;
    }>
  ): void {
    const current = this.bulkDraftStateByKind[kind];
    this.bulkDraftStateByKind = {
      ...this.bulkDraftStateByKind,
      [kind]: {
        isOpen: next.isOpen ?? current.isOpen,
        drafts: next.drafts ?? current.drafts,
        error: next.error ?? current.error,
        nextDraftId: next.nextDraftId ?? current.nextDraftId
      }
    } as BulkDraftStateMap;
  }

  private resetBulkModal(kind: BulkKind): void {
    this.updateBulkState(kind, { isOpen: false, drafts: [], error: '' });
  }

  openCameraBulkModal(): void {
    const state = this.getBulkState('camera');
    const result = this.bulkEndpointUiStateService.buildDraftsFromEndpoints<ExternalEndpoint, CameraBulkDraft>({
      endpoints: this.getExternalEndpointsByType('camera'),
      nextDraftId: state.nextDraftId,
      mapEndpointToDraft: (camera) => ({
        endpointId: camera.id,
        name: camera.name,
        description: camera.description,
        requiresPoe: camera.requiresPoe,
        poeDrawWatts: camera.poeDrawWatts,
        connection: this.getBulkCameraConnectionValue(camera)
      })
    });
    this.updateBulkState('camera', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: '',
      isOpen: true
    });
  }

  closeCameraBulkModal(): void {
    this.resetBulkModal('camera');
  }

  addCameraBulkDraft(): void {
    const state = this.getBulkState('camera');
    const result = this.bulkEndpointUiStateService.addDraft<CameraBulkDraft>({
      drafts: state.drafts,
      nextDraftId: state.nextDraftId,
      createDraft: () => ({
        endpointId: null,
        name: '',
        description: '',
        requiresPoe: true,
        poeDrawWatts: 12,
        connection: ''
      })
    });
    this.updateBulkState('camera', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: ''
    });
  }

  removeCameraBulkDraft(draftId: number): void {
    this.updateBulkState('camera', {
      drafts: this.bulkEndpointUiStateService.removeDraft(this.getBulkState('camera').drafts, draftId)
    });
  }

  trackByCameraBulkDraftId(_index: number, draft: CameraBulkDraft): number {
    return this.bulkEndpointUiStateService.getTrackByDraftId(_index, draft);
  }

  applyCameraBulkEditor(): void {
    const state = this.getBulkState('camera');
    const result = this.bulkEndpointFacadeService.applyCameraBulk({
      drafts: state.drafts,
      placedItems: this.placedItems,
      externalEndpoints: this.externalEndpoints,
      nextExternalEndpointId: this.nextExternalEndpointId,
      parseConnection: (value) => this.portLinkCodec.parseBulkCameraConnection(value),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      getTargetMetadata: (itemId) => this.getBulkTargetMetadata(itemId),
      getRackPortKey: (itemId, port, side) => this.portLinkCodec.getRackPortKey(itemId, port, side),
      getExistingLink: (connection) => this.getParsedLinkAtConnection(connection),
      getPortAssignment: (item, port, side) => this.getPortAssignment(item, port, side),
      encodeExternalLinkAssignment: (endpointId) => this.portLinkCodec.encodeExternalLinkAssignment(endpointId),
      encodeRackLinkAssignment: (itemId, port, side) => this.portLinkCodec.encodeRackLinkAssignment(itemId, port, side),
      normalizePoeWatts: (value) => this.normalizePoeWatts(value)
    });
    if (!result.ok) {
      this.updateBulkState('camera', { error: result.error });
      this.pushToast(result.error, result.toastKind);
      return;
    }
    this.placedItems = result.placedItems;
    this.externalEndpoints = result.externalEndpoints;
    this.nextExternalEndpointId = result.nextExternalEndpointId;

    this.invalidateTopologyCaches();
    this.persistState();
    this.resetBulkModal('camera');
    this.pushToast(`Bulk-updated ${result.updatedCount} camera${result.updatedCount === 1 ? '' : 's'}.`, 'success');
  }

  openWirelessApBulkModal(): void {
    const state = this.getBulkState('wireless-ap');
    const result = this.bulkEndpointUiStateService.buildDraftsFromEndpoints<ExternalEndpoint, WirelessApBulkDraft>({
      endpoints: this.getExternalEndpointsByType('wireless-ap'),
      nextDraftId: state.nextDraftId,
      mapEndpointToDraft: (endpoint) => ({
        endpointId: endpoint.id,
        name: endpoint.name,
        description: endpoint.description,
        requiresPoe: endpoint.requiresPoe,
        poeDrawWatts: endpoint.poeDrawWatts,
        connection: this.getBulkCameraConnectionValue(endpoint)
      })
    });
    this.updateBulkState('wireless-ap', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: '',
      isOpen: true
    });
  }

  closeWirelessApBulkModal(): void {
    this.resetBulkModal('wireless-ap');
  }

  addWirelessApBulkDraft(): void {
    const state = this.getBulkState('wireless-ap');
    const result = this.bulkEndpointUiStateService.addDraft<WirelessApBulkDraft>({
      drafts: state.drafts,
      nextDraftId: state.nextDraftId,
      createDraft: () => ({
        endpointId: null,
        name: '',
        description: '',
        requiresPoe: true,
        poeDrawWatts: 15,
        connection: ''
      })
    });
    this.updateBulkState('wireless-ap', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: ''
    });
  }

  removeWirelessApBulkDraft(draftId: number): void {
    this.updateBulkState('wireless-ap', {
      drafts: this.bulkEndpointUiStateService.removeDraft(this.getBulkState('wireless-ap').drafts, draftId)
    });
  }

  trackByWirelessApBulkDraftId(_index: number, draft: WirelessApBulkDraft): number {
    return this.bulkEndpointUiStateService.getTrackByDraftId(_index, draft);
  }

  applyWirelessApBulkEditor(): void {
    const state = this.getBulkState('wireless-ap');
    const result = this.bulkEndpointFacadeService.applyWirelessApBulk({
      drafts: state.drafts,
      placedItems: this.placedItems,
      externalEndpoints: this.externalEndpoints,
      nextExternalEndpointId: this.nextExternalEndpointId,
      parseConnection: (value) => this.portLinkCodec.parseBulkCameraConnection(value),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      getTargetMetadata: (itemId) => this.getBulkTargetMetadata(itemId),
      getRackPortKey: (itemId, port, side) => this.portLinkCodec.getRackPortKey(itemId, port, side),
      getExistingLink: (connection) => this.getParsedLinkAtConnection(connection),
      getPortAssignment: (item, port, side) => this.getPortAssignment(item, port, side),
      encodeExternalLinkAssignment: (endpointId) => this.portLinkCodec.encodeExternalLinkAssignment(endpointId),
      encodeRackLinkAssignment: (itemId, port, side) => this.portLinkCodec.encodeRackLinkAssignment(itemId, port, side),
      normalizePoeWatts: (value) => this.normalizePoeWatts(value)
    });
    if (!result.ok) {
      this.updateBulkState('wireless-ap', { error: result.error });
      this.pushToast(result.error, result.toastKind);
      return;
    }
    this.placedItems = result.placedItems;
    this.externalEndpoints = result.externalEndpoints;
    this.nextExternalEndpointId = result.nextExternalEndpointId;

    this.invalidateTopologyCaches();
    this.persistState();
    this.resetBulkModal('wireless-ap');
    this.pushToast(
      `Bulk-updated ${result.updatedCount} wireless AP${result.updatedCount === 1 ? '' : 's'}.`,
      'success'
    );
  }

  openEthernetBulkModal(): void {
    const state = this.getBulkState('ethernet-jack');
    const result = this.bulkEndpointUiStateService.buildDraftsFromEndpoints<ExternalEndpoint, EthernetBulkDraft>({
      endpoints: this.getExternalEndpointsByType('ethernet-jack'),
      nextDraftId: state.nextDraftId,
      mapEndpointToDraft: (endpoint) => ({
        endpointId: endpoint.id,
        name: endpoint.name,
        description: endpoint.description,
        connection: this.getBulkCameraConnectionValue(endpoint)
      })
    });
    this.updateBulkState('ethernet-jack', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: '',
      isOpen: true
    });
  }

  closeEthernetBulkModal(): void {
    this.resetBulkModal('ethernet-jack');
  }

  addEthernetBulkDraft(): void {
    const state = this.getBulkState('ethernet-jack');
    const result = this.bulkEndpointUiStateService.addDraft<EthernetBulkDraft>({
      drafts: state.drafts,
      nextDraftId: state.nextDraftId,
      createDraft: () => ({
        endpointId: null,
        name: '',
        description: '',
        connection: ''
      })
    });
    this.updateBulkState('ethernet-jack', {
      drafts: result.drafts,
      nextDraftId: result.nextDraftId,
      error: ''
    });
  }

  removeEthernetBulkDraft(draftId: number): void {
    this.updateBulkState('ethernet-jack', {
      drafts: this.bulkEndpointUiStateService.removeDraft(this.getBulkState('ethernet-jack').drafts, draftId)
    });
  }

  trackByEthernetBulkDraftId(_index: number, draft: EthernetBulkDraft): number {
    return this.bulkEndpointUiStateService.getTrackByDraftId(_index, draft);
  }

  applyEthernetBulkEditor(): void {
    const state = this.getBulkState('ethernet-jack');
    const result = this.bulkEndpointFacadeService.applyEthernetBulk({
      drafts: state.drafts,
      placedItems: this.placedItems,
      externalEndpoints: this.externalEndpoints,
      nextExternalEndpointId: this.nextExternalEndpointId,
      parseConnection: (value) => this.portLinkCodec.parseBulkCameraConnection(value),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      getTargetMetadata: (itemId) => this.getBulkTargetMetadata(itemId),
      getRackPortKey: (itemId, port, side) => this.portLinkCodec.getRackPortKey(itemId, port, side),
      getExistingLink: (connection) => this.getParsedLinkAtConnection(connection),
      getPortAssignment: (item, port, side) => this.getPortAssignment(item, port, side),
      encodeExternalLinkAssignment: (endpointId) => this.portLinkCodec.encodeExternalLinkAssignment(endpointId),
      encodeRackLinkAssignment: (itemId, port, side) => this.portLinkCodec.encodeRackLinkAssignment(itemId, port, side)
    });
    if (!result.ok) {
      this.updateBulkState('ethernet-jack', { error: result.error });
      this.pushToast(result.error, result.toastKind);
      return;
    }
    this.placedItems = result.placedItems;
    this.externalEndpoints = result.externalEndpoints;
    this.nextExternalEndpointId = result.nextExternalEndpointId;

    this.invalidateTopologyCaches();
    this.persistState();
    this.resetBulkModal('ethernet-jack');
    this.pushToast(
      `Bulk-updated ${result.updatedCount} ethernet jack${result.updatedCount === 1 ? '' : 's'}.`,
      'success'
    );
  }

  updateExternalEndpointName(endpointId: number, value: string): void {
    this.externalEndpoints = this.endpointFacadeService.updateExternalEndpointName(this.externalEndpoints, endpointId, value);
    this.invalidateTopologyCaches();
    this.persistState();
  }

  updateExternalEndpointDescription(endpointId: number, value: string): void {
    this.externalEndpoints = this.endpointFacadeService.updateExternalEndpointDescription(this.externalEndpoints, endpointId, value);
    this.persistState();
  }

  updateExternalEndpointRequiresPoe(endpointId: number, value: boolean): void {
    this.externalEndpoints = this.endpointFacadeService.updateExternalEndpointRequiresPoe(this.externalEndpoints, endpointId, value);
    this.invalidateTopologyCaches();
    this.persistState();
  }

  updateExternalEndpointPoeDraw(endpointId: number, value: number): void {
    this.externalEndpoints = this.endpointFacadeService.updateExternalEndpointPoeDraw(
      this.externalEndpoints,
      endpointId,
      value,
      (input) => this.normalizePoeWatts(input)
    );
    this.invalidateTopologyCaches();
    this.persistState();
  }

  getExternalEndpointConnectionDisplay(endpoint: ExternalEndpoint): string {
    return this.endpointFacadeService.getExternalEndpointConnectionDisplay(endpoint, this.getAllPlacedItems());
  }

  removeExternalEndpoint(endpointId: number): void {
    this.unlinkExternalEndpoint(endpointId);
    this.externalEndpoints = this.endpointFacadeService.removeExternalEndpointById(this.externalEndpoints, endpointId);
    this.invalidateTopologyCaches();
    this.pushToast('External endpoint removed.', 'info');
    this.persistState();
  }

  updateItemName(itemId: number, value: string): void {
    this.placedItems = this.rackItemFacadeService.updateItemName(this.placedItems, itemId, value);
    this.invalidateTopologyCaches();
    this.persistState();
  }

  updateItemDescription(itemId: number, value: string): void {
    this.placedItems = this.rackItemFacadeService.updateItemDescription(this.placedItems, itemId, value);
    this.persistState();
  }

  updateItemSwitchRole(itemId: number, value: SwitchRole): void {
    this.placedItems = this.rackItemFacadeService.updateItemSwitchRole(
      this.placedItems,
      itemId,
      value,
      (templateId) => this.getTemplateById(templateId)?.category === 'switch'
    );
    this.invalidateTopologyCaches();
    this.persistState();
  }

  getReplacementTemplates(item: PlacedItem): EquipmentTemplate[] {
    const currentTemplate = this.getTemplateById(item.templateId);
    if (!currentTemplate) {
      return [];
    }
    return this.equipmentTemplates.filter((template) => template.category === currentTemplate.category);
  }

  replaceItemTemplate(itemId: number, nextTemplateId: string): void {
    const replacement = this.rackItemFacadeService.replaceItemTemplate({
      placedItems: this.placedItems,
      itemId,
      nextTemplateId,
      selectedRackUnits: this.selectedRackUnits,
      getTemplateById: (templateId) => this.getTemplateById(templateId),
      sanitizeSwitchRole: (switchRole, templateId) => this.sanitizeSwitchRole(switchRole as SwitchRole | undefined, templateId),
      canPlaceTemplateAtUnitInItems: (items, template, unit) => this.canPlaceTemplateAtUnitInItems(items, template, unit),
      packOrderedItems: (items, rackUnits) => this.packOrderedItems(items, rackUnits)
    });

    if (!replacement.ok) {
      if (replacement.reason === 'item_not_found' || replacement.reason === 'same_template') {
        return;
      }
      if (replacement.reason === 'template_missing') {
        this.pushToast('Template not found for replacement.', 'error');
        return;
      }
      if (replacement.reason === 'category_mismatch') {
        this.pushToast('Replacement must be in the same component category.', 'warning');
        return;
      }
      if (replacement.reason === 'no_space') {
        this.pushToast('Cannot replace component. The replacement does not fit in the current rack.', 'error');
      }
      return;
    }

    this.placedItems = replacement.placedItems;
    const replacementSide: PortSide = replacement.replacementSide;
    const replacementPortCapacity = replacement.replacementPortCapacity;

    this.placedItems = this.applyPortAssignmentMutation((itemsById) => {
      const mutable = itemsById.get(itemId);
      if (!mutable) {
        return;
      }

      for (const key of Object.keys(mutable.portAssignments)) {
        const port = Number(key);
        if (!Number.isInteger(port) || port < 1 || port <= replacementPortCapacity) {
          continue;
        }
        this.clearPortLinkInMap(itemsById, itemId, port, replacementSide);
      }

      for (const key of Object.keys(mutable.patchPanelBackAssignments)) {
        const port = Number(key);
        if (!Number.isInteger(port) || port < 1 || port <= replacementPortCapacity) {
          continue;
        }
        this.clearPortLinkInMap(itemsById, itemId, port, 'back');
      }
    });

    this.invalidateTopologyCaches();
    this.persistState();

    this.pushToast(
      replacement.rearranged
        ? `Replaced ${replacement.currentTemplate.name} with ${replacement.nextTemplate.name} and rearranged components to fit.`
        : `Replaced ${replacement.currentTemplate.name} with ${replacement.nextTemplate.name}.`,
      'success'
    );
  }

  toggleCategory(category: TemplateCategory): void {
    this.collapsedCategories = {
      ...this.collapsedCategories,
      [category]: !this.collapsedCategories[category]
    };
    this.persistState();
  }

  isCategoryCollapsed(category: TemplateCategory): boolean {
    return this.collapsedCategories[category];
  }

  toggleItemForm(itemId: number): void {
    this.collapsedItemForms = {
      ...this.collapsedItemForms,
      [itemId]: !this.collapsedItemForms[itemId]
    };
    this.persistState();
  }

  isItemFormCollapsed(itemId: number): boolean {
    return this.collapsedItemForms[itemId] ?? true;
  }

  unitIsOccupied(unit: number): boolean {
    return this.itemAtUnit(unit) !== null;
  }

  itemStartsAtUnit(unit: number): PlacedItem | null {
    return this.placedItems.find((item) => item.startUnit === unit) ?? null;
  }

  itemEndsAtUnit(unit: number): boolean {
    const item = this.itemAtUnit(unit);
    if (!item) {
      return false;
    }
    const template = this.getTemplateById(item.templateId);
    if (!template) {
      return false;
    }
    return unit === item.startUnit - template.heightU + 1;
  }

  itemAtUnit(unit: number): PlacedItem | null {
    return (
      this.placedItems.find((item) => {
        const template = this.getTemplateById(item.templateId);
        if (!template) {
          return false;
        }
        const endUnit = item.startUnit - template.heightU + 1;
        return unit <= item.startUnit && unit >= endUnit;
      }) ?? null
    );
  }

  isMovingItem(itemId: number): boolean {
    return this.movingItemId === itemId;
  }

  placeSelectedTemplate(): void {
    const template = this.selectedTemplate;
    if (!template) {
      this.pushToast('Select a template first.', 'warning');
      return;
    }
    this.placeTemplateAtUnit(template, this.selectedUnit, true);
  }

  beginMove(itemId: number): void {
    this.movingItemId = itemId;
    this.pushToast('Select a destination rack unit to move this item.', 'info');
  }

  cancelMove(): void {
    this.movingItemId = null;
    this.persistState();
  }

  removeItem(itemId: number): void {
    this.unlinkRackItem(itemId);
    const nextState = this.rackItemFacadeService.removeItemState({
      placedItems: this.placedItems,
      collapsedItemForms: this.collapsedItemForms,
      itemId
    });
    this.placedItems = nextState.placedItems;
    this.collapsedItemForms = nextState.collapsedItemForms;
    this.invalidateTopologyCaches();
    if (this.movingItemId === itemId) {
      this.movingItemId = null;
    }
    this.itemModalFacadeService.onItemRemoved({
      itemId,
      selectedItemId: this.selectedModalItemId,
      pendingItemId: this.modalPendingItemId,
      setSelectedItemId: (value) => {
        this.selectedModalItemId = value;
      },
      setPendingItemId: (value) => {
        this.modalPendingItemId = value;
      },
      setIsLoading: (value) => {
        this.isModalLoading = value;
      }
    });
    this.pushToast('Item removed.', 'info');
    this.persistState();
  }

  onItemDragStart(itemId: number, event: DragEvent): void {
    this.draggedItemId = itemId;
    this.draggedTemplateId = null;
    event.dataTransfer?.setData(this.itemDragType, String(itemId));
    event.dataTransfer?.setData('text/plain', `item:${itemId}`);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onItemDragEnd(): void {
    this.draggedItemId = null;
    this.dragOverUnit = null;
  }

  onTemplateDragStart(templateId: string, event: DragEvent): void {
    this.draggedTemplateId = templateId;
    this.draggedItemId = null;
    event.dataTransfer?.setData(this.templateDragType, templateId);
    event.dataTransfer?.setData('text/plain', `template:${templateId}`);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  onTemplateDragEnd(): void {
    this.draggedTemplateId = null;
    this.dragOverUnit = null;
  }

  onRackDragOver(unit: number, event: DragEvent): void {
    const dropEffect = this.rackItemFacadeService.getRackDragEffect({
      draggedItemId: this.draggedItemId,
      draggedTemplateId: this.draggedTemplateId,
      dataTransferItemId: event.dataTransfer?.getData(this.itemDragType) ?? '',
      dataTransferTemplateId: event.dataTransfer?.getData(this.templateDragType) ?? ''
    });
    if (!dropEffect) {
      return;
    }
    event.preventDefault();
    this.dragOverUnit = unit;
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = dropEffect;
    }
  }

  onRackDrop(unit: number, event: DragEvent): void {
    event.preventDefault();
    const action = this.rackItemFacadeService.getRackDropAction({
      draggedTemplateId: this.draggedTemplateId,
      draggedItemId: this.draggedItemId,
      dataTransferTemplateId: event.dataTransfer?.getData(this.templateDragType) ?? '',
      dataTransferItemId: event.dataTransfer?.getData(this.itemDragType) ?? ''
    });

    if (action.kind === 'template') {
      const template = this.getTemplateById(action.templateId);
      if (template) {
        this.placeTemplateAtUnit(template, unit, false);
      }
      this.onTemplateDragEnd();
      return;
    }
    if (action.kind !== 'item') {
      this.onItemDragEnd();
      return;
    }

    this.moveItemWithRearrange(action.itemId, unit);
    this.onItemDragEnd();
  }

  private placeTemplateAtUnit(
    template: EquipmentTemplate,
    startUnit: number,
    usePendingDetails: boolean,
  ): void {
    this.selectedTemplateId = template.id;
    this.selectedUnit = startUnit;
    if (!usePendingDetails) {
      this.pendingComponentName = template.name;
      this.pendingComponentDescription = template.description;
    }

    const result = this.rackLayoutFacadeService.placeTemplateAtUnit({
      template,
      startUnit,
      usePendingDetails,
      selectedTemplateId: this.selectedTemplateId,
      pendingComponentName: this.pendingComponentName,
      pendingComponentDescription: this.pendingComponentDescription,
      nextPlacedItemId: this.nextPlacedItemId,
      placedItems: this.placedItems,
      getDefaultSwitchRole: (selectedTemplate) => this.getDefaultSwitchRole(selectedTemplate) as string | undefined,
      canPlaceTemplateAtUnitInItems: (items, selectedTemplate, unit) =>
        this.canPlaceTemplateAtUnitInItems(items, selectedTemplate, unit),
      rearrangeWithInsertion: (existingItems, insertedItem, destinationUnit) =>
        this.rearrangeWithInsertion(existingItems, insertedItem, destinationUnit)
    });

    if (!result.ok) {
      this.pushToast(result.message, 'error');
      return;
    }

    this.placedItems = result.placedItems;
    this.nextPlacedItemId = result.nextPlacedItemId;
    this.invalidateTopologyCaches();
    this.pushToast(result.message, 'success');
    this.persistState();
  }

  private moveItemWithRearrange(itemId: number, destinationUnit: number): void {
    const templateName =
      this.getTemplateById(this.placedItems.find((candidate) => candidate.id === itemId)?.templateId ?? '')?.name ?? 'Component';
    const result = this.rackLayoutFacadeService.moveItemWithRearrange({
      placedItems: this.placedItems,
      itemId,
      destinationUnit,
      templateName,
      getTemplateById: (templateId) => this.getTemplateById(templateId),
      canPlaceTemplateAtUnitInItems: (items, template, unit) => this.canPlaceTemplateAtUnitInItems(items, template, unit),
      rearrangeWithInsertion: (existingItems, insertedItem, unit) => this.rearrangeWithInsertion(existingItems, insertedItem, unit)
    });

    if (!result.ok) {
      if (result.shouldClearMoveSelection) {
        this.movingItemId = null;
      }
      if (result.message) {
        this.pushToast(result.message, 'error');
      }
      return;
    }

    this.placedItems = result.placedItems;
    this.invalidateTopologyCaches();
    this.selectedUnit = result.movedUnit;
    this.movingItemId = null;
    this.pushToast(result.message, 'success');
    this.persistState();
  }

  private persistState(force = false): void {
    this.rackPersistenceService.schedulePersist(
      () => this.rackPersistenceService.saveCurrentDesign(this.storageKey, this.buildPersistedNetworkDesign()),
      force
    );
  }

  private hydrateState(): void {
    const applied = this.rackPersistenceService.loadCurrentDesign<EquipmentTemplate, PlacedItem, ExternalEndpoint>({
      storageKey: this.storageKey,
      applyConfigurationParams: this.getPersistenceApplyConfigurationParams()
    });
    if (!applied) {
      return;
    }
    this.applyResolvedConfiguration(applied);
  }

  private applyConfiguration(config: Partial<PersistedRackConfiguration>): void {
    const applied = this.rackPersistenceService.applyConfiguration<EquipmentTemplate, PlacedItem, ExternalEndpoint>({
      ...this.getPersistenceApplyConfigurationParams(),
      config
    });
    this.applyResolvedConfiguration(applied);
  }

  private getPersistenceApplyConfigurationParams() {
    return {
      rackOptions: this.rackOptions,
      equipmentTemplates: this.equipmentTemplates,
      getTemplateById: (templateId: string) => this.getTemplateById(templateId),
      sanitizeSwitchRole: (switchRole: string | undefined, templateId: string) =>
        this.sanitizeSwitchRole(switchRole as SwitchRole | undefined, templateId) as string | undefined,
      normalizePoeWatts: (value: unknown) => this.normalizePoeWatts(value),
      externalTypeLabels: this.externalTypeLabels,
      currentSelectedRackUnits: this.selectedRackUnits,
      currentCollapsedCategories: this.collapsedCategories
    };
  }

  private applyResolvedConfiguration(applied: AppliedConfigurationResult<PlacedItem, ExternalEndpoint>): void {
    this.plannedRooms = applied.plannedRooms;
    this.plannedRacks = applied.plannedRacks as PlannedRackConfiguration[];
    this.activeRoomId = applied.activeRoomId;
    this.activeRackId = applied.activeRackId;
    this.nextPlannedRoomNumber = this.plannedRooms.length + 1;
    this.nextPlannedRackNumber = this.plannedRacks.length + 1;
    this.selectedRackUnits = applied.selectedRackUnits as RackOption['units'];
    this.selectedUnit = applied.selectedUnit;
    this.selectedTemplateId = applied.selectedTemplateId;
    this.pendingComponentName = applied.pendingComponentName;
    this.pendingComponentDescription = applied.pendingComponentDescription;
    this.collapsedCategories = applied.collapsedCategories as Record<TemplateCategory, boolean>;
    this.collapsedItemForms = applied.collapsedItemForms;
    this.placedItems = applied.placedItems;
    this.externalEndpoints = applied.externalEndpoints;
    this.cameraListCollapsed = applied.cameraListCollapsed;
    this.wirelessApListCollapsed = applied.wirelessApListCollapsed;
    this.ethernetListCollapsed = applied.ethernetListCollapsed;
    this.nextPlacedItemId = applied.nextPlacedItemId;
    this.nextExternalEndpointId = applied.nextExternalEndpointId;

    this.closeItemModal();
    this.movingItemId = null;
    this.draggedItemId = null;
    this.draggedTemplateId = null;
    this.dragOverUnit = null;
    this.invalidateTopologyCaches();
  }

  private rearrangeItemsForRackSize(newRackUnits: number): PlacedItem[] | null {
    return this.rackLayout.rearrangeItemsForRackSize(
      this.placedItems,
      newRackUnits,
      (templateId) => this.getTemplateById(templateId)
    );
  }

  private rearrangeWithInsertion(
    existingItems: PlacedItem[],
    insertedItem: PlacedItem,
    destinationUnit: number,
  ): PlacedItem[] | null {
    return this.rackLayout.rearrangeWithInsertion(
      existingItems,
      insertedItem,
      destinationUnit,
      this.selectedRackUnits,
      (templateId) => this.getTemplateById(templateId)
    );
  }

  private canPlaceTemplateAtUnitInItems(
    items: PlacedItem[],
    template: EquipmentTemplate,
    startUnit: number,
  ): boolean {
    return this.rackLayout.canPlaceTemplateAtUnitInItems(
      items,
      template,
      startUnit,
      this.selectedRackUnits,
      (templateId) => this.getTemplateById(templateId)
    );
  }

  private packOrderedItems(orderedItems: PlacedItem[], rackUnits: number): PlacedItem[] | null {
    return this.rackLayout.packOrderedItems(orderedItems, rackUnits, (templateId) => this.getTemplateById(templateId));
  }

  private connectPorts(
    sourceItemId: number,
    sourcePort: number,
    sourceSide: PortSide,
    targetItemId: number,
    targetPort: number,
    targetSide: PortSide,
  ): void {
    if (sourceItemId === targetItemId) {
      return;
    }

    const allPlacedItems = this.getAllPlacedItems();
    const allExternalEndpoints = this.getAllExternalEndpoints();
    const result = this.endpointFacadeService.connectPorts({
      placedItems: allPlacedItems,
      externalEndpoints: allExternalEndpoints,
      sourceItemId,
      sourcePort,
      sourceSide,
      targetItemId,
      targetPort,
      targetSide,
      getPortAssignment: (item, portNumber, side) => this.getPortAssignment(item, portNumber, side)
    });
    this.applyTopologyState(result.placedItems, result.externalEndpoints);
    this.pushToast(`Linked ports ${sourcePort} and ${targetPort}.`, 'success');
  }

  private connectPortToExternalEndpoint(
    sourceItemId: number,
    sourcePort: number,
    sourceSide: PortSide,
    targetEndpointId: number,
    targetEndpointRoomId: string | null = null,
  ): void {
    const allPlacedItems = this.getAllPlacedItems();
    const allExternalEndpoints = this.getAllExternalEndpoints();
    const result = this.endpointFacadeService.connectPortToExternalEndpoint({
      placedItems: allPlacedItems,
      externalEndpoints: allExternalEndpoints,
      sourceItemId,
      sourcePort,
      sourceSide,
      targetEndpointId,
      targetEndpointRoomId,
      getPortAssignment: (item, portNumber, side) => this.getPortAssignment(item, portNumber, side)
    });
    this.applyTopologyState(result.placedItems, result.externalEndpoints);
    this.pushToast('Linked rack port to external endpoint.', 'success');
  }

  private clearPortLink(itemId: number, portNumber: number, side: PortSide): void {
    const allPlacedItems = this.getAllPlacedItems();
    const allExternalEndpoints = this.getAllExternalEndpoints();
    const result = this.endpointFacadeService.clearPortLink({
      placedItems: allPlacedItems,
      externalEndpoints: allExternalEndpoints,
      itemId,
      portNumber,
      side,
      getPortAssignment: (item, port, assignmentSide) => this.getPortAssignment(item, port, assignmentSide)
    });
    this.applyTopologyState(result.placedItems, result.externalEndpoints);
    this.pushToast('Port link removed.', 'info');
  }

  private clearPortLinkInMap(
    itemsById: Map<number, PlacedItem>,
    itemId: number,
    portNumber: number,
    side: PortSide,
  ): void {
    this.externalEndpoints = this.portAssignmentService.clearPortLinkInMap({
      itemsById,
      externalEndpoints: this.externalEndpoints,
      itemId,
      portNumber,
      side,
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      getPortAssignment: (item, port, assignmentSide) => this.getPortAssignment(item, port, assignmentSide)
    });
  }

  private unlinkExternalEndpoint(endpointId: number): void {
    const allPlacedItems = this.getAllPlacedItems();
    const allExternalEndpoints = this.getAllExternalEndpoints();
    const result = this.endpointFacadeService.unlinkExternalEndpoint({
      placedItems: allPlacedItems,
      externalEndpoints: allExternalEndpoints,
      endpointId,
      getPortAssignment: (item, port, assignmentSide) => this.getPortAssignment(item, port, assignmentSide)
    });
    this.applyTopologyState(result.placedItems, result.externalEndpoints);
  }

  private unlinkRackItem(itemId: number): void {
    const item = this.placedItems.find((candidate) => candidate.id === itemId);
    if (!item) {
      return;
    }

    for (const side of this.getPortSidesForItem(item)) {
      for (const port of this.getPortNumbers(item)) {
        this.clearPortLink(itemId, port, side);
      }
    }
  }

  private applyPortAssignmentMutation(
    mutator: (itemsById: Map<number, PlacedItem>) => void,
  ): PlacedItem[] {
    return this.portAssignmentService.applyPortAssignmentMutation(this.placedItems, mutator);
  }

  private setPortAssignmentValue(
    item: PlacedItem,
    portNumber: number,
    value: string,
    side: PortSide = 'primary',
  ): void {
    const updated = this.portAssignmentService.setPortAssignmentValue(item, portNumber, value, side);
    item.portAssignments = updated.portAssignments;
    item.patchPanelBackAssignments = updated.patchPanelBackAssignments;
  }

  private getBulkCameraConnectionValue(camera: ExternalEndpoint): string {
    const parsed = this.portLinkCodec.parseLinkAssignment(camera.linkAssignment);
    if (!parsed || parsed.targetType !== 'rack') {
      return '';
    }
    return `rack:${parsed.targetItemId}:${parsed.targetPort}:${parsed.targetSide}`;
  }

  private getBulkConnectionStatus(itemId: number, port: number, side: PortSide, endpointId: number | null): string {
    return this.portPresenterService.getBulkConnectionStatus({
      itemId,
      port,
      side,
      endpointId,
      placedItems: this.getAllPlacedItems(),
      externalEndpoints: this.getAllExternalEndpoints(),
      parseLinkAssignment: (value) => this.portLinkCodec.parseLinkAssignment(value),
      getPortAssignment: (item, portNumber, assignmentSide) => this.getPortAssignment(item, portNumber, assignmentSide)
    });
  }

  private getBulkConnectionOptions(endpointId: number | null): CameraBulkConnectionOption[] {
    return this.bulkEndpointOptionsService.buildOptions({
      placedItems: this.getAllPlacedItems(),
      endpointId,
      getTotalPorts: (item) => this.getTotalPorts(item),
      getPortSidesForItem: (item) => this.getPortSidesForItem(item),
      encodeEndpointValueForRack: (itemId, port, side) => this.portLinkCodec.encodeEndpointValueForRack(itemId, port, side),
      getStatusSuffix: (itemId, port, side, currentEndpointId) =>
        this.getBulkConnectionStatus(itemId, port, side, currentEndpointId)
    });
  }

  private getBulkTargetMetadata(itemId: number): { totalPorts: number; validSides: PortSide[] } | null {
    const targetItem = this.getAllPlacedItems().find((placed) => placed.id === itemId);
    if (!targetItem) {
      return null;
    }
    return {
      totalPorts: this.getTotalPorts(targetItem),
      validSides: this.getPortSidesForItem(targetItem)
    };
  }

  private getParsedLinkAtConnection(connection: { itemId: number; port: number; side: PortSide }) {
    const targetItem = this.getAllPlacedItems().find((placed) => placed.id === connection.itemId);
    if (!targetItem) {
      return null;
    }
    return this.portLinkCodec.parseLinkAssignment(
      this.getPortAssignment(targetItem, connection.port, connection.side)
    );
  }

  private getConnectedPoeCameraIdsFromRackPort(
    sourceItemId: number,
    sourcePort: number,
    sourceSide: PortSide,
  ): Set<number> {
    return this.topologyTraversal.getConnectedPoeEndpointIdsFromRackPort({
      start: { itemId: sourceItemId, port: sourcePort, side: sourceSide },
      getNeighbors: (node) => this.getTraversalNeighbors(node),
      getNodeKey: (node) => this.portLinkCodec.getTraversalKey(node),
      isPoeEndpointId: (endpointId) => {
        const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === endpointId);
        return !!endpoint && (endpoint.type === 'camera' || endpoint.type === 'wireless-ap') && endpoint.requiresPoe;
      }
    });
  }

  private tracePoeCameraPaths(switchItemId: number): PoeCameraPathDetail[] {
    const switchItem = this.getAllPlacedItems().find((item) => item.id === switchItemId);
    if (!switchItem) {
      return [];
    }
    const startPorts = Array.from({ length: this.getTotalPorts(switchItem) }, (_, index) => index + 1);
    const traced = this.topologyTraversal.tracePoeEndpoints({
      startRackItemId: switchItemId,
      startPorts,
      getNeighbors: (node) => this.getTraversalNeighbors(node),
      getNodeKey: (node) => this.portLinkCodec.getTraversalKey(node),
      getPoeEndpointById: (endpointId) => {
        const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === endpointId);
        if (!endpoint || !(endpoint.type === 'camera' || endpoint.type === 'wireless-ap') || !endpoint.requiresPoe) {
          return null;
        }
        return { id: endpoint.id, name: endpoint.name, watts: endpoint.poeDrawWatts };
      },
      getNodeLabel: (node) => this.getTraversalNodeLabel(node)
    });

    return traced.map((path) => ({
      cameraId: path.endpointId,
      cameraName: path.endpointName,
      watts: path.watts,
      path: path.path
    }));
  }

  private getTraversalNeighbors(
    node: { kind: 'rack'; itemId: number; port: number; side: PortSide } | { kind: 'external'; endpointId: number }
  ): Array<{ kind: 'rack'; itemId: number; port: number; side: PortSide } | { kind: 'external'; endpointId: number }> {
    if (node.kind === 'external') {
      const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === node.endpointId);
      if (!endpoint) {
        return [];
      }
      const parsed = this.portLinkCodec.parseLinkAssignment(endpoint.linkAssignment);
      if (!parsed || parsed.targetType !== 'rack') {
        return [];
      }
      return [
        {
          kind: 'rack',
          itemId: parsed.targetItemId,
          port: parsed.targetPort,
          side: parsed.targetSide
        }
      ];
    }

    const item = this.getAllPlacedItems().find((candidate) => candidate.id === node.itemId);
    if (!item) {
      return [];
    }

    const neighbors: Array<{ kind: 'rack'; itemId: number; port: number; side: PortSide } | { kind: 'external'; endpointId: number }> = [];
    if (this.isPatchPanel(item) && (node.side === 'front' || node.side === 'back')) {
      neighbors.push({
        kind: 'rack',
        itemId: node.itemId,
        port: node.port,
        side: node.side === 'front' ? 'back' : 'front'
      });
    }

    const parsed = this.portLinkCodec.parseLinkAssignment(this.getPortAssignment(item, node.port, node.side));
    if (!parsed) {
      return neighbors;
    }

    if (parsed.targetType === 'external') {
      neighbors.push({ kind: 'external', endpointId: parsed.targetEndpointId });
    } else {
      neighbors.push({
        kind: 'rack',
        itemId: parsed.targetItemId,
        port: parsed.targetPort,
        side: parsed.targetSide
      });
    }

    return neighbors;
  }

  private getTraversalNodeLabel(
    node: { kind: 'rack'; itemId: number; port: number; side: PortSide } | { kind: 'external'; endpointId: number }
  ): string {
    if (node.kind === 'external') {
      const endpoint = this.getAllExternalEndpoints().find((candidate) => candidate.id === node.endpointId);
      return endpoint ? this.getEndpointNetworkLabel(endpoint) : `Endpoint ${node.endpointId}`;
    }

    const item = this.getAllPlacedItems().find((candidate) => candidate.id === node.itemId);
    const itemName = item ? this.getItemNetworkLabel(item) : `Item ${node.itemId}`;
    const side = node.side === 'primary' ? '' : ` ${node.side}`;
    return `${itemName} p${node.port}${side}`;
  }

  dismissToast(toastId: number): void {
    const timer = this.toastTimers.get(toastId);
    if (timer) {
      clearTimeout(timer);
      this.toastTimers.delete(toastId);
    }
    this.toasts = this.toasts.filter((toast) => toast.id !== toastId);
  }

  private pushToast(text: string, kind: ToastKind = 'info'): void {
    const toast: ToastMessage = {
      id: this.nextToastId++,
      text,
      kind
    };
    this.toasts = [...this.toasts, toast];

    const timer = setTimeout(() => {
      this.dismissToast(toast.id);
    }, this.toastDurationMs);
    this.toastTimers.set(toast.id, timer);
  }

  private buildNetworkMapData(): NetworkMapData {
    const allPlacedItems = this.getAllPlacedItems();
    const allExternalEndpoints = this.getAllExternalEndpoints();
    return this.networkMapService.buildNetworkMapData({
      items: allPlacedItems,
      isTrunkItem: (item) => this.isTrunkItem(item),
      getBranchKind: (item) => this.getBranchKind(item),
      getItemId: (item) => item.id,
      getItemStartUnit: (item) => item.startUnit,
      getItemName: (item) => item.customName,
      getItemContext: (item) => this.getItemLocationSummary(item.id),
      getItemDisplayLabel: (item) => this.getItemNetworkLabel(item),
      getItemRoomName: (item) => this.getItemRoomName(item.id),
      getItemRackName: (item) => this.getItemRackName(item.id),
      getItemCategory: (item) => this.getTemplateById(item.templateId)?.category,
      getTotalPorts: (item) => this.getTotalPorts(item),
      findItemById: (itemId) => allPlacedItems.find((candidate) => candidate.id === itemId),
      endpoints: allExternalEndpoints,
      findEndpointById: (endpointId) => allExternalEndpoints.find((candidate) => candidate.id === endpointId),
      getEndpointLabel: (endpoint) => this.getEndpointNetworkLabel(endpoint),
      getTraversalNeighbors: (node) => this.getTraversalNeighbors(node),
      getTraversalKey: (node) => this.portLinkCodec.getTraversalKey(node)
    });
  }

  private isTrunkItem(item: PlacedItem): boolean {
    return this.isFirewallItem(item) || this.isCoreSwitchItem(item);
  }

  private isFirewallItem(item: PlacedItem): boolean {
    return this.getTemplateById(item.templateId)?.category === 'firewall';
  }

  private isCoreSwitchItem(item: PlacedItem): boolean {
    const template = this.getTemplateById(item.templateId);
    if (!template || template.category !== 'switch') {
      return false;
    }
    return this.getSwitchRole(item, template) === 'core';
  }

  private getBranchKind(item: PlacedItem): BranchKind | null {
    const template = this.getTemplateById(item.templateId);
    if (!template || template.category !== 'switch') {
      return null;
    }
    if (this.getSwitchRole(item, template) !== 'access') {
      return null;
    }
    return (template.poeBudgetW ?? 0) > 0 ? 'poe' : 'access';
  }

  private invalidateTopologyCaches(): void {
    this.topologyCacheService.invalidateTopology();
    this.portOptionsVersion += 1;
  }

  private normalizePoeWatts(value: unknown): number {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    return Math.max(0, Math.round(numeric * 10) / 10);
  }

  private sanitizeSwitchRole(value: unknown, templateId: string): SwitchRole | undefined {
    const template = this.getTemplateById(templateId);
    if (!template || template.category !== 'switch') {
      return undefined;
    }
    if (value === 'core' || value === 'access') {
      return value;
    }
    return this.getDefaultSwitchRole(template);
  }

  private getDefaultSwitchRole(template: EquipmentTemplate): SwitchRole | undefined {
    if (template.category !== 'switch') {
      return undefined;
    }
    return (template.poeBudgetW ?? 0) > 0 ? 'access' : 'core';
  }

  private getSwitchRole(item: PlacedItem, template: EquipmentTemplate): SwitchRole | undefined {
    if (template.category !== 'switch') {
      return undefined;
    }
    return item.switchRole ?? this.getDefaultSwitchRole(template);
  }
}
