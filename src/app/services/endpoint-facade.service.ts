import { Injectable, inject } from '@angular/core';
import { ExternalEndpoint } from '../models/endpoint.models';
import { ExternalEndpointType } from '../models/rack-template.models';
import { PlacedItem } from '../models/design.models';
import { PortAssignmentService, PortAssignmentSide } from './port-assignment.service';
import { ParsedLinkAssignment, PortLinkCodecService } from './port-link-codec.service';
import { ExternalEndpointService } from './external-endpoint.service';

@Injectable({ providedIn: 'root' })
export class EndpointFacadeService {
  private readonly portAssignmentService = inject(PortAssignmentService);
  private readonly portLinkCodecService = inject(PortLinkCodecService);
  private readonly externalEndpointService = inject(ExternalEndpointService);

  addExternalEndpoint(params: {
    endpoints: ExternalEndpoint[];
    type: ExternalEndpointType;
    nextExternalEndpointId: number;
    nameInput: string;
    descriptionInput: string;
    requiresPoeInput: boolean;
    poeWattsInput: number;
    typeLabel: string;
    normalizePoeWatts: (value: unknown) => number;
  }): {
    endpoints: ExternalEndpoint[];
    nextExternalEndpointId: number;
    reset: { name: string; description: string; requiresPoe: boolean; poeDrawWatts: number };
    message: string;
  } {
    const result = this.externalEndpointService.addEndpoint(params);
    const reset =
      params.type === 'camera'
        ? { name: '', description: '', requiresPoe: true, poeDrawWatts: 12 }
        : params.type === 'wireless-ap'
          ? { name: '', description: '', requiresPoe: true, poeDrawWatts: 15 }
          : { name: '', description: '', requiresPoe: false, poeDrawWatts: 0 };

    return {
      endpoints: result.endpoints,
      nextExternalEndpointId: result.nextExternalEndpointId,
      reset,
      message: `${params.typeLabel} added.`
    };
  }

  updateExternalEndpointName(endpoints: ExternalEndpoint[], endpointId: number, value: string): ExternalEndpoint[] {
    return this.externalEndpointService.updateName(endpoints, endpointId, value);
  }

  updateExternalEndpointDescription(endpoints: ExternalEndpoint[], endpointId: number, value: string): ExternalEndpoint[] {
    return this.externalEndpointService.updateDescription(endpoints, endpointId, value);
  }

  updateExternalEndpointRequiresPoe(endpoints: ExternalEndpoint[], endpointId: number, value: boolean): ExternalEndpoint[] {
    return this.externalEndpointService.updateRequiresPoe(endpoints, endpointId, value);
  }

  updateExternalEndpointPoeDraw(
    endpoints: ExternalEndpoint[],
    endpointId: number,
    value: number,
    normalizePoeWatts: (value: unknown) => number,
  ): ExternalEndpoint[] {
    return this.externalEndpointService.updatePoeDraw(endpoints, endpointId, value, normalizePoeWatts);
  }

  removeExternalEndpointById(endpoints: ExternalEndpoint[], endpointId: number): ExternalEndpoint[] {
    return this.externalEndpointService.removeById(endpoints, endpointId);
  }

  resolvePortLinkAction(endpointValue: string):
    | { kind: 'none' }
    | { kind: 'clear' }
    | { kind: 'connect-external'; endpointId: number; roomId: string | null }
    | { kind: 'connect-rack'; itemId: number; port: number; side: PortAssignmentSide } {
    if (!endpointValue) {
      return { kind: 'clear' };
    }

    const target = this.portLinkCodecService.decodeEndpointValue(endpointValue);
    if (!target) {
      return { kind: 'none' };
    }

    if (target.kind === 'external') {
      return { kind: 'connect-external', endpointId: target.endpointId, roomId: target.roomId };
    }

    return { kind: 'connect-rack', itemId: target.itemId, port: target.port, side: target.side };
  }

  connectPorts(params: {
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortAssignmentSide;
    targetItemId: number;
    targetPort: number;
    targetSide: PortAssignmentSide;
    getPortAssignment: (item: PlacedItem, portNumber: number, side: PortAssignmentSide) => string;
  }): { placedItems: PlacedItem[]; externalEndpoints: ExternalEndpoint[] } {
    return this.portAssignmentService.connectPorts({
      ...params,
      parseLinkAssignment: (value) => this.portLinkCodecService.parseLinkAssignment(value),
      encodeRackLinkAssignment: (targetId, port, side) => this.portLinkCodecService.encodeRackLinkAssignment(targetId, port, side)
    });
  }

  connectPortToExternalEndpoint(params: {
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortAssignmentSide;
    targetEndpointId: number;
    targetEndpointRoomId?: string | null;
    getPortAssignment: (item: PlacedItem, portNumber: number, side: PortAssignmentSide) => string;
  }): { placedItems: PlacedItem[]; externalEndpoints: ExternalEndpoint[] } {
    return this.portAssignmentService.connectPortToExternalEndpoint({
      ...params,
      parseLinkAssignment: (value) => this.portLinkCodecService.parseLinkAssignment(value),
      encodeRackLinkAssignment: (targetId, port, side) => this.portLinkCodecService.encodeRackLinkAssignment(targetId, port, side),
      encodeExternalLinkAssignment: (endpointId, roomId) => this.portLinkCodecService.encodeExternalLinkAssignment(endpointId, roomId)
    });
  }

  clearPortLink(params: {
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    itemId: number;
    portNumber: number;
    side: PortAssignmentSide;
    getPortAssignment: (item: PlacedItem, port: number, assignmentSide: PortAssignmentSide) => string;
  }): { placedItems: PlacedItem[]; externalEndpoints: ExternalEndpoint[] } {
    return this.portAssignmentService.clearPortLink({
      ...params,
      parseLinkAssignment: (value) => this.portLinkCodecService.parseLinkAssignment(value)
    });
  }

  unlinkExternalEndpoint(params: {
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    endpointId: number;
    getPortAssignment: (item: PlacedItem, port: number, assignmentSide: PortAssignmentSide) => string;
  }): { placedItems: PlacedItem[]; externalEndpoints: ExternalEndpoint[] } {
    return this.portAssignmentService.unlinkExternalEndpoint({
      ...params,
      parseLinkAssignment: (value) => this.portLinkCodecService.parseLinkAssignment(value)
    });
  }

  getExternalEndpointConnectionDisplay(endpoint: ExternalEndpoint, placedItems: PlacedItem[]): string {
    return this.externalEndpointService.getConnectionDisplay(
      endpoint,
      placedItems,
      (value: string | undefined): ParsedLinkAssignment | null => this.portLinkCodecService.parseLinkAssignment(value)
    );
  }
}
