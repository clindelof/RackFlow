export interface RackOption {
  units: 12 | 24 | 42;
  label: string;
  description: string;
}

export type TemplateCategory = 'switch' | 'patch-panel' | 'firewall' | 'ups' | 'server';

export type ExternalEndpointType = 'camera' | 'wireless-ap' | 'ethernet-jack';

export interface EquipmentTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  heightU: number;
  description: string;
  ports?: number;
  poeBudgetW?: number;
  switchLayer?: 2 | 3;
  powerNote?: string;
}
