import { Injectable } from '@angular/core';
import { LinkableEndpoint } from '../models/design.models';
import { PoeCameraPathDetail } from '../models/network.models';

@Injectable({ providedIn: 'root' })
export class TopologyCacheService {
  private readonly portNumberCache: Record<number, number[]> = {};
  private readonly linkableEndpointCache = new Map<string, { version: number; data: LinkableEndpoint[] }>();
  private readonly poePathCache = new Map<number, { version: number; data: PoeCameraPathDetail[] }>();
  private readonly poeUsageCache = new Map<number, { version: number; used: number }>();
  private networkMapCache: { version: number; data: unknown } | null = null;
  private topologyVersion = 0;

  getPortNumbers(total: number): number[] {
    if (!this.portNumberCache[total]) {
      this.portNumberCache[total] = Array.from({ length: total }, (_, index) => index + 1);
    }
    return this.portNumberCache[total];
  }

  getOrComputeLinkableEndpoints(cacheKey: string, compute: () => LinkableEndpoint[]): LinkableEndpoint[] {
    const cached = this.linkableEndpointCache.get(cacheKey);
    if (cached && cached.version === this.topologyVersion) {
      return cached.data;
    }

    const data = compute();
    this.linkableEndpointCache.set(cacheKey, { version: this.topologyVersion, data });
    return data;
  }

  getOrComputePoeUsage(itemId: number, compute: () => number): number {
    const cached = this.poeUsageCache.get(itemId);
    if (cached && cached.version === this.topologyVersion) {
      return cached.used;
    }

    const used = compute();
    this.poeUsageCache.set(itemId, { version: this.topologyVersion, used });
    return used;
  }

  getOrComputePoePaths(itemId: number, compute: () => PoeCameraPathDetail[]): PoeCameraPathDetail[] {
    const cached = this.poePathCache.get(itemId);
    if (cached && cached.version === this.topologyVersion) {
      return cached.data;
    }

    const data = compute();
    this.poePathCache.set(itemId, { version: this.topologyVersion, data });
    return data;
  }

  getOrComputeNetworkMap<T>(compute: () => T): T {
    if (this.networkMapCache && this.networkMapCache.version === this.topologyVersion) {
      return this.networkMapCache.data as T;
    }

    const data = compute();
    this.networkMapCache = { version: this.topologyVersion, data };
    return data;
  }

  invalidateTopology(): void {
    this.topologyVersion += 1;
    this.linkableEndpointCache.clear();
    this.poePathCache.clear();
    this.poeUsageCache.clear();
    this.networkMapCache = null;
  }
}
