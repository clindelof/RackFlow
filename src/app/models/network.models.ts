export interface PoeCameraPathDetail {
  cameraId: number;
  cameraName: string;
  watts: number;
  path: string;
}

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

export interface NetworkMapRackGroup {
  rackName: string;
  branches: NetworkMapBranch[];
}

export interface NetworkMapRoomGroup {
  roomName: string;
  racks: NetworkMapRackGroup[];
}

export interface NetworkMapData {
  trunks: string[];
  branches: NetworkMapBranch[];
  rooms: NetworkMapRoomGroup[];
}
