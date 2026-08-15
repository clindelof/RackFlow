import { Injectable } from '@angular/core';

export type TraversalPortSide = 'primary' | 'front' | 'back';

export type TraversalNode =
  | { kind: 'rack'; itemId: number; port: number; side: TraversalPortSide }
  | { kind: 'external'; endpointId: number };

export interface TraversedPoeEndpoint {
  endpointId: number;
  endpointName: string;
  watts: number;
  path: string;
}

@Injectable({ providedIn: 'root' })
export class TopologyTraversalService {
  getConnectedPoeEndpointIdsFromRackPort(params: {
    start: { itemId: number; port: number; side: TraversalPortSide };
    getNeighbors: (node: TraversalNode) => TraversalNode[];
    getNodeKey: (node: TraversalNode) => string;
    isPoeEndpointId: (endpointId: number) => boolean;
  }): Set<number> {
    const result = new Set<number>();
    const queue: TraversalNode[] = [{ kind: 'rack', ...params.start }];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const node = queue.shift();
      if (!node) {
        break;
      }

      const key = params.getNodeKey(node);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);

      if (node.kind === 'external') {
        if (params.isPoeEndpointId(node.endpointId)) {
          result.add(node.endpointId);
        }
        continue;
      }

      for (const neighbor of params.getNeighbors(node)) {
        queue.push(neighbor);
      }
    }

    return result;
  }

  tracePoeEndpoints(params: {
    startRackItemId: number;
    startPorts: number[];
    getNeighbors: (node: TraversalNode) => TraversalNode[];
    getNodeKey: (node: TraversalNode) => string;
    getPoeEndpointById: (endpointId: number) => { id: number; name: string; watts: number } | null;
    getNodeLabel: (node: TraversalNode) => string;
  }): TraversedPoeEndpoint[] {
    const queue: TraversalNode[] = [];
    const visited = new Set<string>();
    const parent = new Map<string, string | null>();
    const nodeByKey = new Map<string, TraversalNode>();
    const resultsByEndpointId = new Map<number, TraversedPoeEndpoint>();

    const enqueue = (node: TraversalNode, parentKey: string | null): void => {
      const key = params.getNodeKey(node);
      if (visited.has(key)) {
        return;
      }
      visited.add(key);
      parent.set(key, parentKey);
      nodeByKey.set(key, node);
      queue.push(node);
    };

    for (const port of params.startPorts) {
      enqueue({ kind: 'rack', itemId: params.startRackItemId, port, side: 'primary' }, null);
    }

    while (queue.length > 0) {
      const node = queue.shift();
      if (!node) {
        break;
      }

      if (node.kind === 'external') {
        const endpoint = params.getPoeEndpointById(node.endpointId);
        if (endpoint && !resultsByEndpointId.has(endpoint.id)) {
          const key = params.getNodeKey(node);
          resultsByEndpointId.set(endpoint.id, {
            endpointId: endpoint.id,
            endpointName: endpoint.name,
            watts: endpoint.watts,
            path: this.buildPathString(key, parent, nodeByKey, params.getNodeLabel)
          });
        }
      }

      const currentKey = params.getNodeKey(node);
      for (const next of params.getNeighbors(node)) {
        enqueue(next, currentKey);
      }
    }

    return Array.from(resultsByEndpointId.values()).sort((a, b) => a.endpointName.localeCompare(b.endpointName));
  }

  private buildPathString(
    endKey: string,
    parent: Map<string, string | null>,
    nodeByKey: Map<string, TraversalNode>,
    getNodeLabel: (node: TraversalNode) => string
  ): string {
    const pathKeys: string[] = [];
    let current: string | null = endKey;
    while (current) {
      pathKeys.push(current);
      current = parent.get(current) ?? null;
    }
    pathKeys.reverse();

    const labels = pathKeys
      .map((key) => nodeByKey.get(key))
      .filter((node): node is TraversalNode => !!node)
      .map((node) => getNodeLabel(node));

    return labels.join(' -> ');
  }
}
