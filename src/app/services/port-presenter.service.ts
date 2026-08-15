import { Injectable } from '@angular/core';
import { LinkableEndpoint, PlacedItem, PortSide } from '../models/design.models';
import { ExternalEndpoint } from '../models/endpoint.models';
import { ExternalEndpointType } from '../models/rack-template.models';
import { ParsedLinkAssignment } from './port-link-codec.service';

@Injectable({ providedIn: 'root' })
export class PortPresenterService {
  getPortSidesForItem(isPatchPanel: boolean): PortSide[] {
    return isPatchPanel ? ['front', 'back'] : ['primary'];
  }

  getPortSideLabel(side: PortSide): string {
    if (side === 'front') {
      return 'Front';
    }
    if (side === 'back') {
      return 'Back';
    }
    return 'Port';
  }

  getPortLinkValue(params: {
    assignment: string;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    encodeEndpointValueForExternal: (endpointId: number) => string;
    encodeEndpointValueForRack: (itemId: number, port: number, side: PortSide) => string;
  }): string {
    const link = params.parseLinkAssignment(params.assignment);
    if (!link) {
      return '';
    }

    if (link.targetType === 'external') {
      return params.encodeEndpointValueForExternal(link.targetEndpointId);
    }

    return params.encodeEndpointValueForRack(link.targetItemId, link.targetPort, link.targetSide);
  }

  getPortConnectionDisplay(params: {
    assignment: string;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    externalEndpoints: ExternalEndpoint[];
    placedItems: PlacedItem[];
  }): string | null {
    const link = params.parseLinkAssignment(params.assignment);
    if (!link) {
      return null;
    }

    if (link.targetType === 'external') {
      const external = params.externalEndpoints.find((endpoint) => endpoint.id === link.targetEndpointId);
      if (!external) {
        return null;
      }
      return `Connected to ${external.name}`;
    }

    const target = params.placedItems.find((candidate) => candidate.id === link.targetItemId);
    if (!target) {
      return null;
    }
    const sideLabel = link.targetSide === 'primary' ? '' : ` (${link.targetSide})`;
    return `Connected to ${target.customName} port ${link.targetPort}${sideLabel}`;
  }

  buildLinkableEndpoints(params: {
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortSide;
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    externalTypeLabels: Record<ExternalEndpointType, string>;
    getTotalPorts: (item: PlacedItem) => number;
    getPortSidesForItem: (item: PlacedItem) => PortSide[];
    getPortAssignment: (item: PlacedItem, portNumber: number, side: PortSide) => string;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    encodeEndpointValueForExternal: (endpointId: number) => string;
    encodeEndpointValueForRack: (itemId: number, port: number, side: PortSide) => string;
  }): LinkableEndpoint[] {
    const endpoints: LinkableEndpoint[] = [];

    for (const targetItem of params.placedItems) {
      if (targetItem.id === params.sourceItemId) {
        continue;
      }

      const totalPorts = params.getTotalPorts(targetItem);
      if (!totalPorts) {
        continue;
      }

      for (const targetSide of params.getPortSidesForItem(targetItem)) {
        for (let targetPort = 1; targetPort <= totalPorts; targetPort += 1) {
          const status = this.getEndpointStatusLabel({
            sourceItemId: params.sourceItemId,
            sourcePort: params.sourcePort,
            sourceSide: params.sourceSide,
            targetItemId: targetItem.id,
            targetPort,
            targetSide,
            placedItems: params.placedItems,
            externalEndpoints: params.externalEndpoints,
            parseLinkAssignment: params.parseLinkAssignment,
            getPortAssignment: params.getPortAssignment
          });
          const sideLabel = targetSide === 'primary' ? '' : ` (${targetSide})`;
          endpoints.push({
            value: params.encodeEndpointValueForRack(targetItem.id, targetPort, targetSide),
            label: `${targetItem.customName} (U${targetItem.startUnit}) - Port ${targetPort}${sideLabel}${status}`
          });
        }
      }
    }

    for (const external of params.externalEndpoints) {
      const status = this.getExternalEndpointStatusLabel({
        sourceItemId: params.sourceItemId,
        sourcePort: params.sourcePort,
        sourceSide: params.sourceSide,
        endpointId: external.id,
        placedItems: params.placedItems,
        externalEndpoints: params.externalEndpoints,
        parseLinkAssignment: params.parseLinkAssignment
      });
      endpoints.push({
        value: params.encodeEndpointValueForExternal(external.id),
        label: `${external.name} (${params.externalTypeLabels[external.type]})${status}`
      });
    }

    return endpoints;
  }

  getBulkConnectionStatus(params: {
    itemId: number;
    port: number;
    side: PortSide;
    endpointId: number | null;
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: PlacedItem, portNumber: number, side: PortSide) => string;
  }): string {
    const item = params.placedItems.find((candidate) => candidate.id === params.itemId);
    if (!item) {
      return '';
    }

    const existing = params.parseLinkAssignment(params.getPortAssignment(item, params.port, params.side));
    if (!existing) {
      return ' (available)';
    }
    if (existing.targetType === 'rack') {
      return ' (rack-linked)';
    }
    if (params.endpointId !== null && existing.targetEndpointId === params.endpointId) {
      return ' (current)';
    }

    const endpoint = params.externalEndpoints.find((candidate) => candidate.id === existing.targetEndpointId);
    return endpoint ? ` (assigned to ${endpoint.name})` : ` (assigned to endpoint ${existing.targetEndpointId})`;
  }

  private getEndpointStatusLabel(params: {
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortSide;
    targetItemId: number;
    targetPort: number;
    targetSide: PortSide;
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: PlacedItem, portNumber: number, side: PortSide) => string;
  }): string {
    const targetItem = params.placedItems.find((item) => item.id === params.targetItemId);
    if (!targetItem) {
      return '';
    }

    const existingLink = params.parseLinkAssignment(
      params.getPortAssignment(targetItem, params.targetPort, params.targetSide)
    );
    if (!existingLink) {
      return ' (available)';
    }

    if (existingLink.targetType === 'external') {
      const external = params.externalEndpoints.find((endpoint) => endpoint.id === existingLink.targetEndpointId);
      const endpointName = external?.name ?? `Endpoint ${existingLink.targetEndpointId}`;
      return ` (assigned to ${endpointName})`;
    }

    if (
      existingLink.targetItemId === params.sourceItemId &&
      existingLink.targetPort === params.sourcePort &&
      existingLink.targetSide === params.sourceSide
    ) {
      return ' (connected to this port)';
    }

    const assignedToItem = params.placedItems.find((item) => item.id === existingLink.targetItemId);
    const assignedName = assignedToItem?.customName ?? `Item ${existingLink.targetItemId}`;
    const sideLabel = existingLink.targetSide === 'primary' ? '' : ` ${existingLink.targetSide}`;
    return ` (assigned to ${assignedName} port ${existingLink.targetPort}${sideLabel})`;
  }

  private getExternalEndpointStatusLabel(params: {
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortSide;
    endpointId: number;
    placedItems: PlacedItem[];
    externalEndpoints: ExternalEndpoint[];
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
  }): string {
    const endpoint = params.externalEndpoints.find((candidate) => candidate.id === params.endpointId);
    if (!endpoint || !endpoint.linkAssignment) {
      return ' (available)';
    }

    const link = params.parseLinkAssignment(endpoint.linkAssignment);
    if (!link || link.targetType !== 'rack') {
      return ' (available)';
    }

    if (
      link.targetItemId === params.sourceItemId &&
      link.targetPort === params.sourcePort &&
      link.targetSide === params.sourceSide
    ) {
      return ' (connected to this port)';
    }

    const assignedItem = params.placedItems.find((item) => item.id === link.targetItemId);
    const assignedName = assignedItem?.customName ?? `Item ${link.targetItemId}`;
    const sideLabel = link.targetSide === 'primary' ? '' : ` ${link.targetSide}`;
    return ` (assigned to ${assignedName} port ${link.targetPort}${sideLabel})`;
  }
}
