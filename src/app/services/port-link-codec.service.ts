import { Injectable } from '@angular/core';

export type PortSideCodec = 'primary' | 'front' | 'back';

export type ParsedLinkAssignment =
  | { targetType: 'rack'; targetItemId: number; targetPort: number; targetSide: PortSideCodec }
  | { targetType: 'external'; targetEndpointId: number; targetRoomId: string | null };

export type DecodedEndpointValue =
  | { kind: 'rack'; itemId: number; port: number; side: PortSideCodec }
  | { kind: 'external'; endpointId: number; roomId: string | null };

export type TraversalNodeCodec =
  | { kind: 'rack'; itemId: number; port: number; side: PortSideCodec }
  | { kind: 'external'; endpointId: number };

@Injectable({ providedIn: 'root' })
export class PortLinkCodecService {
  private readonly linkPrefix = 'LINK:';

  encodeRackLinkAssignment(targetItemId: number, targetPort: number, targetSide: PortSideCodec): string {
    return `${this.linkPrefix}${targetItemId}:${targetPort}:${targetSide}`;
  }

  encodeExternalLinkAssignment(targetEndpointId: number, targetRoomId?: string | null): string {
    if (targetRoomId) {
      return `${this.linkPrefix}E:${targetRoomId}:${targetEndpointId}`;
    }
    return `${this.linkPrefix}E:${targetEndpointId}`;
  }

  parseLinkAssignment(value: string | undefined): ParsedLinkAssignment | null {
    if (!value || !value.startsWith(this.linkPrefix)) {
      return null;
    }

    const externalWithRoomMatch = value.match(/^LINK:E:([^:]+):(\d+)$/);
    if (externalWithRoomMatch) {
      return {
        targetType: 'external',
        targetEndpointId: Number(externalWithRoomMatch[2]),
        targetRoomId: externalWithRoomMatch[1]
      };
    }

    const externalMatch = value.match(/^LINK:E:(\d+)$/);
    if (externalMatch) {
      return {
        targetType: 'external',
        targetEndpointId: Number(externalMatch[1]),
        targetRoomId: null
      };
    }

    const rackMatch = value.match(/^LINK:(\d+):(\d+)(?::(primary|front|back))?$/);
    if (!rackMatch) {
      return null;
    }

    return {
      targetType: 'rack',
      targetItemId: Number(rackMatch[1]),
      targetPort: Number(rackMatch[2]),
      targetSide: (rackMatch[3] as PortSideCodec | undefined) ?? 'primary'
    };
  }

  encodeEndpointValueForRack(itemId: number, port: number, side: PortSideCodec): string {
    return `rack:${itemId}:${port}:${side}`;
  }

  encodeEndpointValueForExternal(endpointId: number, roomId?: string | null): string {
    if (roomId) {
      return `external:${roomId}:${endpointId}`;
    }
    return `external:${endpointId}`;
  }

  decodeEndpointValue(value: string): DecodedEndpointValue | null {
    const rackMatch = value.match(/^rack:(\d+):(\d+):(primary|front|back)$/);
    if (rackMatch) {
      return {
        kind: 'rack',
        itemId: Number(rackMatch[1]),
        port: Number(rackMatch[2]),
        side: rackMatch[3] as PortSideCodec
      };
    }

    const externalWithRoomMatch = value.match(/^external:([^:]+):(\d+)$/);
    if (externalWithRoomMatch) {
      return {
        kind: 'external',
        endpointId: Number(externalWithRoomMatch[2]),
        roomId: externalWithRoomMatch[1]
      };
    }

    const externalMatch = value.match(/^external:(\d+)$/);
    if (externalMatch) {
      return {
        kind: 'external',
        endpointId: Number(externalMatch[1]),
        roomId: null
      };
    }

    return null;
  }

  parseBulkCameraConnection(value: string): { itemId: number; port: number; side: PortSideCodec } | null | string {
    const raw = String(value ?? '').trim();
    if (!raw) {
      return null;
    }

    const withSide = raw.match(/^rack:(\d+):(\d+):(primary|front|back)$/);
    if (withSide) {
      return {
        itemId: Number(withSide[1]),
        port: Number(withSide[2]),
        side: withSide[3] as PortSideCodec
      };
    }

    const withoutSide = raw.match(/^rack:(\d+):(\d+)$/);
    if (withoutSide) {
      return {
        itemId: Number(withoutSide[1]),
        port: Number(withoutSide[2]),
        side: 'primary'
      };
    }

    return 'connection must be empty, "rack:<itemId>:<port>", or "rack:<itemId>:<port>:<side>".';
  }

  getRackPortKey(itemId: number, port: number, side: PortSideCodec): string {
    return `${itemId}:${port}:${side}`;
  }

  getTraversalKey(node: TraversalNodeCodec): string {
    if (node.kind === 'external') {
      return `external:${node.endpointId}`;
    }
    return `rack:${node.itemId}:${node.port}:${node.side}`;
  }
}
