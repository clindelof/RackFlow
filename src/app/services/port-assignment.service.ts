import { Injectable } from '@angular/core';
import { ParsedLinkAssignment } from './port-link-codec.service';

export type PortAssignmentSide = 'primary' | 'front' | 'back';

export interface PortAssignableItem {
  id: number;
  portAssignments: Record<number, string>;
  patchPanelBackAssignments: Record<number, string>;
}

export interface LinkAssignableEndpoint {
  id: number;
  linkAssignment: string;
}

@Injectable({ providedIn: 'root' })
export class PortAssignmentService {
  applyPortAssignmentMutation<Item extends PortAssignableItem>(
    placedItems: Item[],
    mutator: (itemsById: Map<number, Item>) => void,
  ): Item[] {
    const byId = new Map<number, Item>();
    for (const item of placedItems) {
      byId.set(item.id, {
        ...item,
        portAssignments: { ...item.portAssignments },
        patchPanelBackAssignments: { ...item.patchPanelBackAssignments }
      });
    }
    mutator(byId);
    return placedItems.map((item) => byId.get(item.id) ?? item);
  }

  setPortAssignmentValue<Item extends PortAssignableItem>(
    item: Item,
    portNumber: number,
    value: string,
    side: PortAssignmentSide = 'primary',
  ): Item {
    const currentAssignments = side === 'back' ? item.patchPanelBackAssignments : item.portAssignments;
    if (!value) {
      const { [portNumber]: _, ...rest } = currentAssignments;
      return side === 'back'
        ? { ...item, patchPanelBackAssignments: rest }
        : { ...item, portAssignments: rest };
    }

    const nextAssignments = {
      ...currentAssignments,
      [portNumber]: value
    };
    return side === 'back'
      ? { ...item, patchPanelBackAssignments: nextAssignments }
      : { ...item, portAssignments: nextAssignments };
  }

  clearPortLinkInMap<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    itemsById: Map<number, Item>;
    externalEndpoints: Endpoint[];
    itemId: number;
    portNumber: number;
    side: PortAssignmentSide;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
  }): Endpoint[] {
    const item = params.itemsById.get(params.itemId);
    if (!item) {
      return params.externalEndpoints;
    }

    const existingLink = params.parseLinkAssignment(params.getPortAssignment(item, params.portNumber, params.side));
    params.itemsById.set(params.itemId, this.setPortAssignmentValue(item, params.portNumber, '', params.side));

    if (!existingLink) {
      return params.externalEndpoints;
    }

    if (existingLink.targetType === 'external') {
      return params.externalEndpoints.map((endpoint) => {
        if (endpoint.id !== existingLink.targetEndpointId) {
          return endpoint;
        }
        const reciprocal = params.parseLinkAssignment(endpoint.linkAssignment);
        if (
          reciprocal &&
          reciprocal.targetType === 'rack' &&
          reciprocal.targetItemId === params.itemId &&
          reciprocal.targetPort === params.portNumber &&
          reciprocal.targetSide === params.side
        ) {
          return { ...endpoint, linkAssignment: '' };
        }
        return endpoint;
      });
    }

    const targetItem = params.itemsById.get(existingLink.targetItemId);
    if (!targetItem) {
      return params.externalEndpoints;
    }

    const targetLink = params.parseLinkAssignment(
      params.getPortAssignment(targetItem, existingLink.targetPort, existingLink.targetSide)
    );
    if (
      targetLink &&
      targetLink.targetType === 'rack' &&
      targetLink.targetItemId === params.itemId &&
      targetLink.targetPort === params.portNumber &&
      targetLink.targetSide === params.side
    ) {
      params.itemsById.set(
        existingLink.targetItemId,
        this.setPortAssignmentValue(targetItem, existingLink.targetPort, '', existingLink.targetSide)
      );
    }

    return params.externalEndpoints;
  }

  clearPortLink<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    itemId: number;
    portNumber: number;
    side: PortAssignmentSide;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    let nextExternalEndpoints = params.externalEndpoints;
    const nextPlacedItems = this.applyPortAssignmentMutation(params.placedItems, (itemsById) => {
      nextExternalEndpoints = this.clearPortLinkInMap({
        itemsById,
        externalEndpoints: nextExternalEndpoints,
        itemId: params.itemId,
        portNumber: params.portNumber,
        side: params.side,
        parseLinkAssignment: params.parseLinkAssignment,
        getPortAssignment: params.getPortAssignment
      });
    });

    return { placedItems: nextPlacedItems, externalEndpoints: nextExternalEndpoints };
  }

  unlinkExternalEndpoint<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    endpointId: number;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    const endpoint = params.externalEndpoints.find((candidate) => candidate.id === params.endpointId);
    if (!endpoint) {
      return { placedItems: params.placedItems, externalEndpoints: params.externalEndpoints };
    }

    const reciprocal = params.parseLinkAssignment(endpoint.linkAssignment);
    if (!reciprocal || reciprocal.targetType !== 'rack') {
      return {
        placedItems: params.placedItems,
        externalEndpoints: params.externalEndpoints.map((candidate) =>
          candidate.id === params.endpointId ? { ...candidate, linkAssignment: '' } : candidate
        )
      };
    }

    const nextPlacedItems = this.applyPortAssignmentMutation(params.placedItems, (itemsById) => {
      const item = itemsById.get(reciprocal.targetItemId);
      if (!item) {
        return;
      }
      const sourceValue = params.getPortAssignment(item, reciprocal.targetPort, reciprocal.targetSide);
      const parsedSource = params.parseLinkAssignment(sourceValue);
      if (
        parsedSource &&
        parsedSource.targetType === 'external' &&
        parsedSource.targetEndpointId === params.endpointId
      ) {
        itemsById.set(
          reciprocal.targetItemId,
          this.setPortAssignmentValue(item, reciprocal.targetPort, '', reciprocal.targetSide)
        );
      }
    });

    return {
      placedItems: nextPlacedItems,
      externalEndpoints: params.externalEndpoints.map((candidate) =>
        candidate.id === params.endpointId ? { ...candidate, linkAssignment: '' } : candidate
      )
    };
  }

  connectPorts<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortAssignmentSide;
    targetItemId: number;
    targetPort: number;
    targetSide: PortAssignmentSide;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
    encodeRackLinkAssignment: (targetItemId: number, targetPort: number, targetSide: PortAssignmentSide) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    if (params.sourceItemId === params.targetItemId) {
      return { placedItems: params.placedItems, externalEndpoints: params.externalEndpoints };
    }

    let nextExternalEndpoints = params.externalEndpoints;
    const nextPlacedItems = this.applyPortAssignmentMutation(params.placedItems, (itemsById) => {
      nextExternalEndpoints = this.clearPortLinkInMap({
        itemsById,
        externalEndpoints: nextExternalEndpoints,
        itemId: params.sourceItemId,
        portNumber: params.sourcePort,
        side: params.sourceSide,
        parseLinkAssignment: params.parseLinkAssignment,
        getPortAssignment: params.getPortAssignment
      });
      nextExternalEndpoints = this.clearPortLinkInMap({
        itemsById,
        externalEndpoints: nextExternalEndpoints,
        itemId: params.targetItemId,
        portNumber: params.targetPort,
        side: params.targetSide,
        parseLinkAssignment: params.parseLinkAssignment,
        getPortAssignment: params.getPortAssignment
      });

      const source = itemsById.get(params.sourceItemId);
      const target = itemsById.get(params.targetItemId);
      if (!source || !target) {
        return;
      }

      itemsById.set(
        params.sourceItemId,
        this.setPortAssignmentValue(
          source,
          params.sourcePort,
          params.encodeRackLinkAssignment(params.targetItemId, params.targetPort, params.targetSide),
          params.sourceSide
        )
      );
      itemsById.set(
        params.targetItemId,
        this.setPortAssignmentValue(
          target,
          params.targetPort,
          params.encodeRackLinkAssignment(params.sourceItemId, params.sourcePort, params.sourceSide),
          params.targetSide
        )
      );
    });

    return { placedItems: nextPlacedItems, externalEndpoints: nextExternalEndpoints };
  }

  connectPortToExternalEndpoint<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    sourceItemId: number;
    sourcePort: number;
    sourceSide: PortAssignmentSide;
    targetEndpointId: number;
    targetEndpointRoomId?: string | null;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
    encodeRackLinkAssignment: (targetItemId: number, targetPort: number, targetSide: PortAssignmentSide) => string;
    encodeExternalLinkAssignment: (targetEndpointId: number, targetEndpointRoomId?: string | null) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    const clearedSource = this.clearPortLink({
      placedItems: params.placedItems,
      externalEndpoints: params.externalEndpoints,
      itemId: params.sourceItemId,
      portNumber: params.sourcePort,
      side: params.sourceSide,
      parseLinkAssignment: params.parseLinkAssignment,
      getPortAssignment: params.getPortAssignment
    });

    const unlinkedTarget = this.unlinkExternalEndpoint({
      placedItems: clearedSource.placedItems,
      externalEndpoints: clearedSource.externalEndpoints,
      endpointId: params.targetEndpointId,
      parseLinkAssignment: params.parseLinkAssignment,
      getPortAssignment: params.getPortAssignment
    });

    const nextPlacedItems = this.applyPortAssignmentMutation(unlinkedTarget.placedItems, (itemsById) => {
      const source = itemsById.get(params.sourceItemId);
      if (!source) {
        return;
      }
      itemsById.set(
        params.sourceItemId,
        this.setPortAssignmentValue(
          source,
          params.sourcePort,
          params.encodeExternalLinkAssignment(params.targetEndpointId, params.targetEndpointRoomId),
          params.sourceSide
        )
      );
    });

    const nextExternalEndpoints = unlinkedTarget.externalEndpoints.map((endpoint) =>
      endpoint.id === params.targetEndpointId
        ? {
            ...endpoint,
            linkAssignment: params.encodeRackLinkAssignment(
              params.sourceItemId,
              params.sourcePort,
              params.sourceSide
            )
          }
        : endpoint
    );

    return { placedItems: nextPlacedItems, externalEndpoints: nextExternalEndpoints };
  }

  unlinkExternalEndpoints<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    endpointIds: number[];
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    let state = {
      placedItems: params.placedItems,
      externalEndpoints: params.externalEndpoints
    };
    for (const endpointId of params.endpointIds) {
      state = this.unlinkExternalEndpoint({
        placedItems: state.placedItems,
        externalEndpoints: state.externalEndpoints,
        endpointId,
        parseLinkAssignment: params.parseLinkAssignment,
        getPortAssignment: params.getPortAssignment
      });
    }
    return state;
  }

  applyExternalPortAssignments<Item extends PortAssignableItem, Endpoint extends LinkAssignableEndpoint>(params: {
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    assignments: Array<{ endpointId: number; itemId: number; port: number; side: PortAssignmentSide }>;
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, portNumber: number, side: PortAssignmentSide) => string;
    encodeExternalLinkAssignment: (targetEndpointId: number) => string;
    encodeRackLinkAssignment: (targetItemId: number, targetPort: number, targetSide: PortAssignmentSide) => string;
  }): { placedItems: Item[]; externalEndpoints: Endpoint[] } {
    let nextExternalEndpoints = params.externalEndpoints;
    const nextPlacedItems = this.applyPortAssignmentMutation(params.placedItems, (itemsById) => {
      for (const assignment of params.assignments) {
        nextExternalEndpoints = this.clearPortLinkInMap({
          itemsById,
          externalEndpoints: nextExternalEndpoints,
          itemId: assignment.itemId,
          portNumber: assignment.port,
          side: assignment.side,
          parseLinkAssignment: params.parseLinkAssignment,
          getPortAssignment: params.getPortAssignment
        });

        const targetItem = itemsById.get(assignment.itemId);
        if (!targetItem) {
          continue;
        }
        itemsById.set(
          assignment.itemId,
          this.setPortAssignmentValue(
            targetItem,
            assignment.port,
            params.encodeExternalLinkAssignment(assignment.endpointId),
            assignment.side
          )
        );

        nextExternalEndpoints = nextExternalEndpoints.map((endpoint) =>
          endpoint.id === assignment.endpointId
            ? {
                ...endpoint,
                linkAssignment: params.encodeRackLinkAssignment(assignment.itemId, assignment.port, assignment.side)
              }
            : endpoint
        );
      }
    });

    return { placedItems: nextPlacedItems, externalEndpoints: nextExternalEndpoints };
  }
}
