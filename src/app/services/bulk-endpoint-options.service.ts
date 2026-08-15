import { Injectable } from '@angular/core';
import { PortAssignmentSide } from './port-assignment.service';

interface RackItemLike {
  id: number;
  customName: string;
}

interface ConnectionOption {
  value: string;
  label: string;
}

@Injectable({ providedIn: 'root' })
export class BulkEndpointOptionsService {
  buildOptions<Item extends RackItemLike>(params: {
    placedItems: Item[];
    endpointId: number | null;
    getTotalPorts: (item: Item) => number;
    getPortSidesForItem: (item: Item) => PortAssignmentSide[];
    encodeEndpointValueForRack: (itemId: number, port: number, side: PortAssignmentSide) => string;
    getStatusSuffix: (itemId: number, port: number, side: PortAssignmentSide, endpointId: number | null) => string;
  }): ConnectionOption[] {
    const options: ConnectionOption[] = [{ value: '', label: 'Not Connected' }];

    for (const targetItem of params.placedItems) {
      const totalPorts = params.getTotalPorts(targetItem);
      if (!totalPorts) {
        continue;
      }
      for (const side of params.getPortSidesForItem(targetItem)) {
        for (let port = 1; port <= totalPorts; port += 1) {
          const value = params.encodeEndpointValueForRack(targetItem.id, port, side);
          const sideLabel = side === 'primary' ? '' : ` ${side}`;
          options.push({
            value,
            label: `${targetItem.customName} p${port}${sideLabel}${params.getStatusSuffix(
              targetItem.id,
              port,
              side,
              params.endpointId
            )}`
          });
        }
      }
    }

    return options;
  }
}
