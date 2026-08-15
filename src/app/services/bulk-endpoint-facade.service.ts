import { Injectable, inject } from '@angular/core';
import {
  BulkEndpointConnection,
  BulkEndpointEditorService,
  BulkEndpointTargetMetadata
} from './bulk-endpoint-editor.service';
import { ParsedLinkAssignment } from './port-link-codec.service';
import { LinkAssignableEndpoint, PortAssignableItem, PortAssignmentService, PortAssignmentSide } from './port-assignment.service';

type EndpointType = 'camera' | 'wireless-ap' | 'ethernet-jack';

interface EndpointDraftBase {
  endpointId: number | null;
  name: string;
  description: string;
  connection: string;
}

interface PoeEndpointDraft extends EndpointDraftBase {
  requiresPoe: boolean;
  poeDrawWatts: number;
}

interface ExternalEndpointLike extends LinkAssignableEndpoint {
  id: number;
  type: EndpointType;
  name: string;
  description: string;
  requiresPoe: boolean;
  poeDrawWatts: number;
}

interface CommonApplyParams<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike> {
  placedItems: Item[];
  externalEndpoints: Endpoint[];
  nextExternalEndpointId: number;
  parseConnection: (value: string) => BulkEndpointConnection | string | null;
  parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
  getTargetMetadata: (itemId: number) => BulkEndpointTargetMetadata | null;
  getRackPortKey: (itemId: number, port: number, side: PortAssignmentSide) => string;
  getExistingLink: (connection: BulkEndpointConnection) => ParsedLinkAssignment | null;
  getPortAssignment: (item: Item, port: number, side: PortAssignmentSide) => string;
  encodeExternalLinkAssignment: (endpointId: number) => string;
  encodeRackLinkAssignment: (itemId: number, port: number, side: PortAssignmentSide) => string;
}

interface ApplySuccess<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike> {
  ok: true;
  placedItems: Item[];
  externalEndpoints: Endpoint[];
  nextExternalEndpointId: number;
  updatedCount: number;
}

interface ApplyFailure {
  ok: false;
  error: string;
  toastKind: 'warning' | 'error';
}

type ApplyResult<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike> =
  | ApplySuccess<Item, Endpoint>
  | ApplyFailure;

@Injectable({ providedIn: 'root' })
export class BulkEndpointFacadeService {
  private readonly bulkEndpointEditor = inject(BulkEndpointEditorService);
  private readonly portAssignmentService = inject(PortAssignmentService);

  applyCameraBulk<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike>(
    params: CommonApplyParams<Item, Endpoint> & {
      drafts: PoeEndpointDraft[];
      normalizePoeWatts: (value: unknown) => number;
    }
  ): ApplyResult<Item, Endpoint> {
    const resolved = this.bulkEndpointEditor.resolveAndValidateRows({
      rows: params.drafts,
      nextExternalEndpointId: params.nextExternalEndpointId,
      parseConnection: params.parseConnection,
      getTargetMetadata: params.getTargetMetadata,
      getRackPortKey: params.getRackPortKey,
      getExistingLink: params.getExistingLink,
      buildResolvedRow: (row, context) => ({
        endpointId: context.endpointId,
        name: row.name.trim() || `Camera ${context.endpointId}`,
        description: row.description.trim(),
        requiresPoe: row.requiresPoe,
        poeDrawWatts: params.normalizePoeWatts(row.poeDrawWatts),
        parsedConnection: context.parsedConnection
      }),
      messages: {
        emptyRows: 'No camera rows to apply.',
        duplicateEndpointId: (rowNumber, endpointId) => `Row ${rowNumber}: duplicate camera id ${endpointId}.`,
        invalidConnection: (rowNumber, message) => `Row ${rowNumber}: ${message}`,
        missingRackItem: (rowNumber, itemId) => `Row ${rowNumber}: rack item ${itemId} does not exist.`,
        outOfRangePort: (rowNumber, itemId, port) =>
          `Row ${rowNumber}: port ${port} is out of range for rack item ${itemId}.`,
        invalidSide: (rowNumber, itemId, side) => `Row ${rowNumber}: side "${side}" is invalid for rack item ${itemId}.`,
        duplicateTarget: (rowNumber, connection) =>
          `Row ${rowNumber}: multiple cameras target rack:${connection.itemId}:${connection.port}:${connection.side}.`,
        rackLinked: (rowNumber, connection) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is linked to another rack port.`,
        assignedToOtherEndpoint: (rowNumber, connection, targetEndpointId) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is assigned to endpoint ${targetEndpointId}.`
      }
    });

    if (!resolved.ok) {
      return this.toFailure(resolved.error);
    }

    return this.applyResolvedRows({
      type: 'camera',
      resolvedRows: resolved.resolvedRows,
      ...params,
      nextExternalEndpointId: resolved.nextExternalEndpointId
    });
  }

  applyWirelessApBulk<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike>(
    params: CommonApplyParams<Item, Endpoint> & {
      drafts: PoeEndpointDraft[];
      normalizePoeWatts: (value: unknown) => number;
    }
  ): ApplyResult<Item, Endpoint> {
    const resolved = this.bulkEndpointEditor.resolveAndValidateRows({
      rows: params.drafts,
      nextExternalEndpointId: params.nextExternalEndpointId,
      parseConnection: params.parseConnection,
      getTargetMetadata: params.getTargetMetadata,
      getRackPortKey: params.getRackPortKey,
      getExistingLink: params.getExistingLink,
      buildResolvedRow: (row, context) => ({
        endpointId: context.endpointId,
        name: row.name.trim() || `Wireless AP ${context.endpointId}`,
        description: row.description.trim(),
        requiresPoe: row.requiresPoe,
        poeDrawWatts: params.normalizePoeWatts(row.poeDrawWatts),
        parsedConnection: context.parsedConnection
      }),
      messages: {
        emptyRows: 'No wireless AP rows to apply.',
        duplicateEndpointId: (rowNumber, endpointId) => `Row ${rowNumber}: duplicate wireless AP id ${endpointId}.`,
        invalidConnection: (rowNumber, message) => `Row ${rowNumber}: ${message}`,
        missingRackItem: (rowNumber, itemId) => `Row ${rowNumber}: rack item ${itemId} does not exist.`,
        outOfRangePort: (rowNumber, itemId, port) =>
          `Row ${rowNumber}: port ${port} is out of range for rack item ${itemId}.`,
        invalidSide: (rowNumber, itemId, side) => `Row ${rowNumber}: side "${side}" is invalid for rack item ${itemId}.`,
        duplicateTarget: (rowNumber, connection) =>
          `Row ${rowNumber}: multiple wireless APs target rack:${connection.itemId}:${connection.port}:${connection.side}.`,
        rackLinked: (rowNumber, connection) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is linked to another rack port.`,
        assignedToOtherEndpoint: (rowNumber, connection, targetEndpointId) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is assigned to endpoint ${targetEndpointId}.`
      }
    });

    if (!resolved.ok) {
      return this.toFailure(resolved.error);
    }

    return this.applyResolvedRows({
      type: 'wireless-ap',
      resolvedRows: resolved.resolvedRows,
      ...params,
      nextExternalEndpointId: resolved.nextExternalEndpointId
    });
  }

  applyEthernetBulk<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike>(
    params: CommonApplyParams<Item, Endpoint> & {
      drafts: EndpointDraftBase[];
    }
  ): ApplyResult<Item, Endpoint> {
    const resolved = this.bulkEndpointEditor.resolveAndValidateRows({
      rows: params.drafts,
      nextExternalEndpointId: params.nextExternalEndpointId,
      parseConnection: params.parseConnection,
      getTargetMetadata: params.getTargetMetadata,
      getRackPortKey: params.getRackPortKey,
      getExistingLink: params.getExistingLink,
      buildResolvedRow: (row, context) => ({
        endpointId: context.endpointId,
        name: row.name.trim() || `Ethernet Jack ${context.endpointId}`,
        description: row.description.trim(),
        requiresPoe: false,
        poeDrawWatts: 0,
        parsedConnection: context.parsedConnection
      }),
      messages: {
        emptyRows: 'No ethernet rows to apply.',
        duplicateEndpointId: (rowNumber, endpointId) => `Row ${rowNumber}: duplicate endpoint id ${endpointId}.`,
        invalidConnection: (rowNumber, message) => `Row ${rowNumber}: ${message}`,
        missingRackItem: (rowNumber, itemId) => `Row ${rowNumber}: rack item ${itemId} does not exist.`,
        outOfRangePort: (rowNumber, itemId, port) =>
          `Row ${rowNumber}: port ${port} is out of range for rack item ${itemId}.`,
        invalidSide: (rowNumber, itemId, side) => `Row ${rowNumber}: side "${side}" is invalid for rack item ${itemId}.`,
        duplicateTarget: (rowNumber, connection) =>
          `Row ${rowNumber}: multiple rows target rack:${connection.itemId}:${connection.port}:${connection.side}.`,
        rackLinked: (rowNumber, connection) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is linked to another rack port.`,
        assignedToOtherEndpoint: (rowNumber, connection, targetEndpointId) =>
          `Row ${rowNumber}: rack:${connection.itemId}:${connection.port}:${connection.side} is assigned to endpoint ${targetEndpointId}.`
      }
    });

    if (!resolved.ok) {
      return this.toFailure(resolved.error);
    }

    return this.applyResolvedRows({
      type: 'ethernet-jack',
      resolvedRows: resolved.resolvedRows,
      ...params,
      nextExternalEndpointId: resolved.nextExternalEndpointId
    });
  }

  private applyResolvedRows<Item extends PortAssignableItem, Endpoint extends ExternalEndpointLike>(params: {
    type: EndpointType;
    resolvedRows: Array<{
      endpointId: number;
      name: string;
      description: string;
      requiresPoe: boolean;
      poeDrawWatts: number;
      parsedConnection: BulkEndpointConnection | null;
    }>;
    nextExternalEndpointId: number;
    placedItems: Item[];
    externalEndpoints: Endpoint[];
    parseLinkAssignment: (value: string | undefined) => ParsedLinkAssignment | null;
    getPortAssignment: (item: Item, port: number, side: PortAssignmentSide) => string;
    encodeExternalLinkAssignment: (endpointId: number) => string;
    encodeRackLinkAssignment: (itemId: number, port: number, side: PortAssignmentSide) => string;
  }): ApplySuccess<Item, Endpoint> {
    const existingTypeEndpoints = params.externalEndpoints
      .filter((endpoint) => endpoint.type === params.type)
      .map((endpoint) => endpoint.id);

    const unlinkedState = this.portAssignmentService.unlinkExternalEndpoints({
      placedItems: params.placedItems,
      externalEndpoints: params.externalEndpoints,
      endpointIds: existingTypeEndpoints,
      parseLinkAssignment: params.parseLinkAssignment,
      getPortAssignment: params.getPortAssignment
    });

    const assignedState = this.portAssignmentService.applyExternalPortAssignments({
      placedItems: unlinkedState.placedItems,
      externalEndpoints: unlinkedState.externalEndpoints,
      assignments: params.resolvedRows
        .filter((row) => row.parsedConnection !== null)
        .map((row) => ({
          endpointId: row.endpointId,
          itemId: row.parsedConnection!.itemId,
          port: row.parsedConnection!.port,
          side: row.parsedConnection!.side
        })),
      parseLinkAssignment: params.parseLinkAssignment,
      getPortAssignment: params.getPortAssignment,
      encodeExternalLinkAssignment: params.encodeExternalLinkAssignment,
      encodeRackLinkAssignment: params.encodeRackLinkAssignment
    });

    const nonTypeEndpoints = assignedState.externalEndpoints.filter((endpoint) => endpoint.type !== params.type);
    const typedEndpoints = params.resolvedRows
      .map((row) => ({
        id: row.endpointId,
        type: params.type,
        name: row.name,
        description: row.description,
        requiresPoe: row.requiresPoe,
        poeDrawWatts: row.poeDrawWatts,
        linkAssignment: row.parsedConnection
          ? params.encodeRackLinkAssignment(row.parsedConnection.itemId, row.parsedConnection.port, row.parsedConnection.side)
          : ''
      }))
      .sort((a, b) => a.id - b.id) as Endpoint[];

    return {
      ok: true,
      placedItems: assignedState.placedItems,
      externalEndpoints: [...nonTypeEndpoints, ...typedEndpoints],
      nextExternalEndpointId: params.nextExternalEndpointId,
      updatedCount: typedEndpoints.length
    };
  }

  private toFailure(error: string): ApplyFailure {
    return {
      ok: false,
      error,
      toastKind: error.startsWith('No ') ? 'warning' : 'error'
    };
  }
}
