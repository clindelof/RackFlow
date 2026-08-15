import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NetworkMapBranch, NetworkMapData, NetworkMapRackGroup, NetworkMapRoomGroup } from '../../models/network.models';

@Component({
  selector: 'app-network-visual-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './network-visual-modal.component.html',
  styleUrl: './network-visual-modal.component.scss'
})
export class NetworkVisualModalComponent {
  @Input({ required: true }) isOpen = false;
  @Input({ required: true }) networkMap: NetworkMapData | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() print = new EventEmitter<void>();

  trackByTrunkName(_index: number, trunk: string): string {
    return trunk;
  }

  trackByBranchItemId(_index: number, branch: NetworkMapBranch): number {
    return branch.branchItemId;
  }

  trackByRoomName(_index: number, room: NetworkMapRoomGroup): string {
    return room.roomName;
  }

  trackByRackName(_index: number, rack: NetworkMapRackGroup): string {
    return rack.rackName;
  }

  trackByMemberLabel(_index: number, member: string): string {
    return member;
  }
}
