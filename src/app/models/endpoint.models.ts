import type { ExternalEndpointType } from './rack-template.models';

export interface ExternalEndpoint {
  id: number;
  type: ExternalEndpointType;
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
  linkAssignment: string;
}

export interface CameraBulkDraft {
  draftId: number;
  endpointId: number | null;
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
  connection: string;
}

export interface EthernetBulkDraft {
  draftId: number;
  endpointId: number | null;
  name: string;
  description: string;
  connection: string;
}

export interface WirelessApBulkDraft {
  draftId: number;
  endpointId: number | null;
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
  connection: string;
}

export interface CameraBulkConnectionOption {
  value: string;
  label: string;
}

export interface BulkDraftRow {
  draftId: number;
  endpointId: number | null;
  name: string;
  description: string;
  connection: string;
  requiresPoe?: boolean;
  poeDrawWatts?: number;
}

export type BulkKind = 'camera' | 'wireless-ap' | 'ethernet-jack';

export interface BulkDraftState<Draft> {
  isOpen: boolean;
  drafts: Draft[];
  error: string;
  nextDraftId: number;
}

export interface BulkDraftStateMap {
  camera: BulkDraftState<CameraBulkDraft>;
  'wireless-ap': BulkDraftState<WirelessApBulkDraft>;
  'ethernet-jack': BulkDraftState<EthernetBulkDraft>;
}
