export type PortSide = 'primary' | 'front' | 'back';
export type SwitchRole = 'core' | 'access';

export interface PlacedItem {
  id: number;
  templateId: string;
  startUnit: number;
  customName: string;
  customDescription: string;
  switchRole?: SwitchRole;
  portAssignments: Record<number, string>;
  patchPanelBackAssignments: Record<number, string>;
}

export interface LinkableEndpoint {
  value: string;
  label: string;
}
