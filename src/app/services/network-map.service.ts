import { Injectable } from '@angular/core';
import { TraversalNode } from './topology-traversal.service';

export type BranchKind = 'access' | 'poe';

export interface NetworkMapBranch {
  branchItemId: number;
  branchName: string;
  branchContext: string;
  roomName: string;
  rackName: string;
  branchKind: BranchKind;
  vlanId: number;
  vlanName: string;
  trunkPath: string;
  roomRoute: string;
  crossesRooms: boolean;
  memberLabels: string[];
}

export interface NetworkMapData {
  trunks: string[];
  branches: NetworkMapBranch[];
  rooms: NetworkMapRoomGroup[];
}

export interface NetworkMapRackGroup {
  rackName: string;
  branches: NetworkMapBranch[];
}

export interface NetworkMapRoomGroup {
  roomName: string;
  racks: NetworkMapRackGroup[];
}

@Injectable({ providedIn: 'root' })
export class NetworkMapService {
  buildNetworkMapData<Item, Endpoint>(params: {
    items: Item[];
    isTrunkItem: (item: Item) => boolean;
    getBranchKind: (item: Item) => BranchKind | null;
    getItemId: (item: Item) => number;
    getItemStartUnit: (item: Item) => number;
    getItemName: (item: Item) => string;
    getItemContext: (item: Item) => string;
    getItemDisplayLabel: (item: Item) => string;
    getItemRoomName: (item: Item) => string;
    getItemRackName: (item: Item) => string;
    getItemCategory: (item: Item) => string | undefined;
    getTotalPorts: (item: Item) => number;
    findItemById: (itemId: number) => Item | undefined;
    endpoints: Endpoint[];
    findEndpointById: (endpointId: number) => Endpoint | undefined;
    getEndpointLabel: (endpoint: Endpoint) => string;
    getTraversalNeighbors: (node: TraversalNode) => TraversalNode[];
    getTraversalKey: (node: TraversalNode) => string;
  }): NetworkMapData {
    const trunkItems = params.items
      .filter((item) => params.isTrunkItem(item))
      .sort((a, b) => params.getItemStartUnit(a) - params.getItemStartUnit(b));
    const trunkIds = new Set(trunkItems.map((item) => params.getItemId(item)));

    const branches = params.items
      .map((item) => ({ item, kind: params.getBranchKind(item) }))
      .filter((candidate): candidate is { item: Item; kind: BranchKind } => candidate.kind !== null)
      .sort((a, b) => params.getItemStartUnit(a.item) - params.getItemStartUnit(b.item))
      .map((candidate, index) => {
        const branchId = params.getItemId(candidate.item);
        const trunkPathIds = this.findNearestTrunkPath({
          startItemId: branchId,
          trunkIds,
          findItemById: params.findItemById,
          getTotalPorts: params.getTotalPorts,
          getTraversalNeighbors: params.getTraversalNeighbors,
          getTraversalKey: params.getTraversalKey
        });
        const trunkPath = trunkPathIds
          ? trunkPathIds
              .map((itemId) => {
                const item = params.findItemById(itemId);
                return item ? params.getItemDisplayLabel(item) : `Item ${itemId}`;
              })
              .join(' -> ')
          : 'No trunk path found';
        const roomRouteNames = trunkPathIds
          ? trunkPathIds
              .map((itemId) => {
                const item = params.findItemById(itemId);
                return item ? params.getItemRoomName(item) : 'Unknown Room';
              })
              .filter((roomName, index, values) => index === 0 || roomName !== values[index - 1])
          : [];
        const roomRoute = roomRouteNames.length > 0 ? roomRouteNames.join(' -> ') : 'No room route found';

        return {
          branchItemId: branchId,
          branchName: params.getItemName(candidate.item),
          branchContext: params.getItemContext(candidate.item),
          roomName: params.getItemRoomName(candidate.item),
          rackName: params.getItemRackName(candidate.item),
          branchKind: candidate.kind,
          vlanId: this.getVlanIdForBranch(index, candidate.kind),
          vlanName: `${params.getItemName(candidate.item)} VLAN`,
          trunkPath,
          roomRoute,
          crossesRooms: roomRouteNames.length > 1,
          memberLabels: this.getBranchMemberLabels({
            branchItemId: branchId,
            trunkIds,
            findItemById: params.findItemById,
            getTotalPorts: params.getTotalPorts,
            getItemCategory: params.getItemCategory,
            getItemName: params.getItemName,
            findEndpointById: params.findEndpointById,
            getEndpointLabel: params.getEndpointLabel,
            getTraversalNeighbors: params.getTraversalNeighbors,
            getTraversalKey: params.getTraversalKey
          })
        };
      });

    return {
      trunks: trunkItems.map((item) => params.getItemDisplayLabel(item)),
      branches,
      rooms: this.buildRoomGroups(branches),
    };
  }

  private buildRoomGroups(branches: NetworkMapBranch[]): NetworkMapRoomGroup[] {
    const rooms = new Map<string, Map<string, NetworkMapBranch[]>>();
    for (const branch of branches) {
      const roomName = branch.roomName || 'Unassigned Room';
      const rackName = branch.rackName || 'Unassigned Rack';
      if (!rooms.has(roomName)) {
        rooms.set(roomName, new Map<string, NetworkMapBranch[]>());
      }
      const racks = rooms.get(roomName)!;
      if (!racks.has(rackName)) {
        racks.set(rackName, []);
      }
      racks.get(rackName)!.push(branch);
    }

    return Array.from(rooms.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([roomName, racks]) => ({
        roomName,
        racks: Array.from(racks.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([rackName, roomBranches]) => ({
            rackName,
            branches: [...roomBranches].sort((a, b) => a.branchName.localeCompare(b.branchName)),
          })),
      }));
  }

  private getBranchMemberLabels<Item, Endpoint>(params: {
    branchItemId: number;
    trunkIds: Set<number>;
    findItemById: (itemId: number) => Item | undefined;
    getTotalPorts: (item: Item) => number;
    getItemCategory: (item: Item) => string | undefined;
    getItemName: (item: Item) => string;
    findEndpointById: (endpointId: number) => Endpoint | undefined;
    getEndpointLabel: (endpoint: Endpoint) => string;
    getTraversalNeighbors: (node: TraversalNode) => TraversalNode[];
    getTraversalKey: (node: TraversalNode) => string;
  }): string[] {
    const branch = params.findItemById(params.branchItemId);
    if (!branch) {
      return [];
    }

    const labels = new Set<string>();
    const queue: TraversalNode[] = [];
    const visited = new Set<string>();

    for (let port = 1; port <= params.getTotalPorts(branch); port += 1) {
      queue.push({ kind: 'rack', itemId: params.branchItemId, port, side: 'primary' });
    }

    while (queue.length > 0) {
      const node = queue.shift();
      if (!node) {
        break;
      }
      const key = params.getTraversalKey(node);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);

      if (node.kind === 'external') {
        const endpoint = params.findEndpointById(node.endpointId);
        if (endpoint) {
          labels.add(params.getEndpointLabel(endpoint));
        }
        continue;
      }

      const item = params.findItemById(node.itemId);
      if (!item) {
        continue;
      }
      if (node.itemId !== params.branchItemId) {
        if (params.trunkIds.has(node.itemId)) {
          continue;
        }
        if (params.getItemCategory(item) === 'server') {
          labels.add(`${params.getItemName(item)} (Server)`);
        }
      }

      const neighbors = params.getTraversalNeighbors(node);
      for (const neighbor of neighbors) {
        if (neighbor.kind === 'rack' && neighbor.itemId !== params.branchItemId && params.trunkIds.has(neighbor.itemId)) {
          continue;
        }
        queue.push(neighbor);
      }
    }

    return Array.from(labels.values()).sort((a, b) => a.localeCompare(b));
  }

  private findNearestTrunkPath<Item>(params: {
    startItemId: number;
    trunkIds: Set<number>;
    findItemById: (itemId: number) => Item | undefined;
    getTotalPorts: (item: Item) => number;
    getTraversalNeighbors: (node: TraversalNode) => TraversalNode[];
    getTraversalKey: (node: TraversalNode) => string;
  }): number[] | null {
    if (params.trunkIds.size === 0) {
      return null;
    }

    const queue: Array<{ itemId: number; port: number; side: 'primary' | 'front' | 'back' }> = [];
    const visitedNodes = new Set<string>();
    const visitedItems = new Set<number>([params.startItemId]);
    const itemParent = new Map<number, number | null>();
    itemParent.set(params.startItemId, null);

    const startItem = params.findItemById(params.startItemId);
    if (!startItem) {
      return null;
    }

    for (let port = 1; port <= params.getTotalPorts(startItem); port += 1) {
      queue.push({ itemId: params.startItemId, port, side: 'primary' });
    }

    while (queue.length > 0) {
      const node = queue.shift();
      if (!node) {
        break;
      }
      const nodeKey = params.getTraversalKey({ kind: 'rack', ...node });
      if (visitedNodes.has(nodeKey)) {
        continue;
      }
      visitedNodes.add(nodeKey);

      const neighbors = params.getTraversalNeighbors({ kind: 'rack', ...node });
      for (const neighbor of neighbors) {
        if (neighbor.kind !== 'rack') {
          continue;
        }
        if (!visitedItems.has(neighbor.itemId)) {
          visitedItems.add(neighbor.itemId);
          itemParent.set(neighbor.itemId, node.itemId);
          if (params.trunkIds.has(neighbor.itemId)) {
            return this.buildItemPath(neighbor.itemId, itemParent);
          }
        }
        queue.push({ itemId: neighbor.itemId, port: neighbor.port, side: neighbor.side });
      }
    }

    return null;
  }

  private buildItemPath(endItemId: number, itemParent: Map<number, number | null>): number[] {
    const path: number[] = [];
    let current: number | null = endItemId;
    while (current !== null) {
      path.push(current);
      current = itemParent.get(current) ?? null;
    }
    path.reverse();
    return path;
  }

  private getVlanIdForBranch(index: number, kind: BranchKind): number {
    const base = kind === 'poe' ? 200 : 100;
    return base + index + 1;
  }
}
