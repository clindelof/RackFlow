import { Injectable } from '@angular/core';
import { ParsedLinkAssignment } from './port-link-codec.service';

export type ExternalEndpointType = 'camera' | 'wireless-ap' | 'ethernet-jack';

export interface ExternalEndpointRecord {
  id: number;
  type: ExternalEndpointType;
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
  linkAssignment: string;
}

interface AddExternalEndpointParams {
  endpoints: ExternalEndpointRecord[];
  type: ExternalEndpointType;
  nextExternalEndpointId: number;
  nameInput: string;
  descriptionInput: string;
  requiresPoeInput: boolean;
  poeWattsInput: number;
  typeLabel: string;
  normalizePoeWatts: (value: unknown) => number;
}

@Injectable({ providedIn: 'root' })
export class ExternalEndpointService {
  getByType(endpoints: ExternalEndpointRecord[], type: ExternalEndpointType): ExternalEndpointRecord[] {
    return endpoints.filter((endpoint) => endpoint.type === type);
  }

  addEndpoint(params: AddExternalEndpointParams): {
    endpoints: ExternalEndpointRecord[];
    nextExternalEndpointId: number;
    endpoint: ExternalEndpointRecord;
  } {
    const supportsPoe = params.type === 'camera' || params.type === 'wireless-ap';
    const endpoint: ExternalEndpointRecord = {
      id: params.nextExternalEndpointId,
      type: params.type,
      name: params.nameInput.trim() || `${params.typeLabel} ${params.nextExternalEndpointId}`,
      description: params.descriptionInput.trim(),
      requiresPoe: supportsPoe ? params.requiresPoeInput : false,
      poeDrawWatts: supportsPoe ? params.normalizePoeWatts(params.poeWattsInput) : 0,
      linkAssignment: ''
    };

    return {
      endpoints: [...params.endpoints, endpoint],
      nextExternalEndpointId: params.nextExternalEndpointId + 1,
      endpoint
    };
  }

  updateName(endpoints: ExternalEndpointRecord[], endpointId: number, value: string): ExternalEndpointRecord[] {
    return endpoints.map((endpoint) => (endpoint.id === endpointId ? { ...endpoint, name: value } : endpoint));
  }

  updateDescription(
    endpoints: ExternalEndpointRecord[],
    endpointId: number,
    value: string,
  ): ExternalEndpointRecord[] {
    return endpoints.map((endpoint) => (endpoint.id === endpointId ? { ...endpoint, description: value } : endpoint));
  }

  updateRequiresPoe(
    endpoints: ExternalEndpointRecord[],
    endpointId: number,
    value: boolean,
  ): ExternalEndpointRecord[] {
    return endpoints.map((endpoint) => (endpoint.id === endpointId ? { ...endpoint, requiresPoe: value } : endpoint));
  }

  updatePoeDraw(
    endpoints: ExternalEndpointRecord[],
    endpointId: number,
    value: number,
    normalizePoeWatts: (value: unknown) => number,
  ): ExternalEndpointRecord[] {
    const normalized = normalizePoeWatts(value);
    return endpoints.map((endpoint) => (endpoint.id === endpointId ? { ...endpoint, poeDrawWatts: normalized } : endpoint));
  }

  removeById(endpoints: ExternalEndpointRecord[], endpointId: number): ExternalEndpointRecord[] {
    return endpoints.filter((endpoint) => endpoint.id !== endpointId);
  }

  getConnectionDisplay<Item extends { id: number; customName: string }>(
    endpoint: ExternalEndpointRecord,
    placedItems: Item[],
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null,
  ): string {
    const parsed = parseLinkAssignment(endpoint.linkAssignment);
    if (!parsed || parsed.targetType !== 'rack') {
      return 'Not Connected';
    }
    const targetItem = placedItems.find((item) => item.id === parsed.targetItemId);
    if (!targetItem) {
      return 'Not Connected';
    }
    const sideLabel = parsed.targetSide === 'primary' ? '' : ` (${parsed.targetSide})`;
    return `Connected to ${targetItem.customName} port ${parsed.targetPort}${sideLabel}`;
  }
}
