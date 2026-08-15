import { Injectable } from '@angular/core';
import { ParsedLinkAssignment } from './port-link-codec.service';
import { PortAssignmentSide } from './port-assignment.service';

export interface BulkEndpointDraftRow {
  endpointId: number | null;
  connection: string;
}

export interface BulkEndpointConnection {
  itemId: number;
  port: number;
  side: PortAssignmentSide;
}

export interface BulkEndpointTargetMetadata {
  totalPorts: number;
  validSides: PortAssignmentSide[];
}

interface ResolveMessages {
  emptyRows: string;
  duplicateEndpointId: (rowNumber: number, endpointId: number) => string;
  invalidConnection: (rowNumber: number, message: string) => string;
  missingRackItem: (rowNumber: number, itemId: number) => string;
  outOfRangePort: (rowNumber: number, itemId: number, port: number) => string;
  invalidSide: (rowNumber: number, itemId: number, side: PortAssignmentSide) => string;
  duplicateTarget: (rowNumber: number, connection: BulkEndpointConnection) => string;
  rackLinked: (rowNumber: number, connection: BulkEndpointConnection) => string;
  assignedToOtherEndpoint: (rowNumber: number, connection: BulkEndpointConnection, targetEndpointId: number) => string;
}

interface ResolveRowsParams<TDraft extends BulkEndpointDraftRow, TResolved> {
  rows: TDraft[];
  nextExternalEndpointId: number;
  parseConnection: (value: string) => BulkEndpointConnection | string | null;
  getTargetMetadata: (itemId: number) => BulkEndpointTargetMetadata | null;
  getRackPortKey: (itemId: number, port: number, side: PortAssignmentSide) => string;
  getExistingLink: (connection: BulkEndpointConnection) => ParsedLinkAssignment | null;
  buildResolvedRow: (
    row: TDraft,
    context: { endpointId: number; parsedConnection: BulkEndpointConnection | null }
  ) => TResolved;
  messages: ResolveMessages;
}

type ResolveRowsResult<TResolved> =
  | { ok: true; resolvedRows: TResolved[]; nextExternalEndpointId: number }
  | { ok: false; error: string };

@Injectable({ providedIn: 'root' })
export class BulkEndpointEditorService {
  resolveAndValidateRows<TDraft extends BulkEndpointDraftRow, TResolved>(
    params: ResolveRowsParams<TDraft, TResolved>
  ): ResolveRowsResult<TResolved> {
    if (params.rows.length === 0) {
      return { ok: false, error: params.messages.emptyRows };
    }

    const rowIds = new Set<number>();
    const requestedPortKeys = new Set<string>();
    const resolvedRows: Array<TResolved & { endpointId: number; parsedConnection: BulkEndpointConnection | null }> = [];
    let nextId = params.nextExternalEndpointId;

    for (const [index, row] of params.rows.entries()) {
      const rowNumber = index + 1;
      const endpointId = row.endpointId ?? nextId++;
      if (rowIds.has(endpointId)) {
        return { ok: false, error: params.messages.duplicateEndpointId(rowNumber, endpointId) };
      }
      rowIds.add(endpointId);

      const parsedConnection = params.parseConnection(row.connection);
      if (typeof parsedConnection === 'string') {
        return { ok: false, error: params.messages.invalidConnection(rowNumber, parsedConnection) };
      }

      if (parsedConnection) {
        const target = params.getTargetMetadata(parsedConnection.itemId);
        if (!target) {
          return { ok: false, error: params.messages.missingRackItem(rowNumber, parsedConnection.itemId) };
        }
        if (parsedConnection.port < 1 || parsedConnection.port > target.totalPorts) {
          return {
            ok: false,
            error: params.messages.outOfRangePort(rowNumber, parsedConnection.itemId, parsedConnection.port)
          };
        }
        if (!target.validSides.includes(parsedConnection.side)) {
          return {
            ok: false,
            error: params.messages.invalidSide(rowNumber, parsedConnection.itemId, parsedConnection.side)
          };
        }
        const key = params.getRackPortKey(parsedConnection.itemId, parsedConnection.port, parsedConnection.side);
        if (requestedPortKeys.has(key)) {
          return { ok: false, error: params.messages.duplicateTarget(rowNumber, parsedConnection) };
        }
        requestedPortKeys.add(key);
      }

      resolvedRows.push(params.buildResolvedRow(row, { endpointId, parsedConnection }) as TResolved & {
        endpointId: number;
        parsedConnection: BulkEndpointConnection | null;
      });
    }

    for (const [index, row] of resolvedRows.entries()) {
      if (!row.parsedConnection) {
        continue;
      }
      const rowNumber = index + 1;
      const existing = params.getExistingLink(row.parsedConnection);
      if (!existing) {
        continue;
      }
      if (existing.targetType === 'rack') {
        return { ok: false, error: params.messages.rackLinked(rowNumber, row.parsedConnection) };
      }
      if (existing.targetEndpointId !== row.endpointId && !rowIds.has(existing.targetEndpointId)) {
        return {
          ok: false,
          error: params.messages.assignedToOtherEndpoint(rowNumber, row.parsedConnection, existing.targetEndpointId)
        };
      }
    }

    return {
      ok: true,
      resolvedRows: resolvedRows as TResolved[],
      nextExternalEndpointId: nextId
    };
  }
}
