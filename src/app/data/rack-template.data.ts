import { EquipmentTemplate, ExternalEndpointType, RackOption, TemplateCategory } from '../models/rack-template.models';

export const RACK_OPTIONS: RackOption[] = [
  { units: 12, label: '12U', description: 'Compact wall-mount or edge rack baseline.' },
  { units: 24, label: '24U', description: 'Balanced footprint for small-to-mid deployments.' },
  { units: 42, label: '42U', description: 'Full-height standard data center cabinet.' }
];

export const CATEGORY_ORDER: TemplateCategory[] = ['switch', 'patch-panel', 'firewall', 'ups', 'server'];

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  switch: 'Switches',
  'patch-panel': 'Patch Panels',
  firewall: 'Firewall Appliances',
  ups: 'UPSs',
  server: 'Servers'
};

export const EXTERNAL_TYPE_LABELS: Record<ExternalEndpointType, string> = {
  camera: 'Camera',
  'wireless-ap': 'Wireless AP',
  'ethernet-jack': 'Ethernet Jack'
};

export const EQUIPMENT_TEMPLATES: EquipmentTemplate[] = [
  {
    id: 'sw-24-l3',
    name: '24 Port Layer 3 Switch 1U',
    category: 'switch',
    heightU: 1,
    description: '24-port Layer 3 switch.',
    ports: 24,
    switchLayer: 3
  },
  {
    id: 'sw-48-l3',
    name: '48 Port Layer 3 Switch 1U',
    category: 'switch',
    heightU: 1,
    description: '48-port Layer 3 switch.',
    ports: 48,
    switchLayer: 3
  },
  {
    id: 'sw-24-poe-150',
    name: '24 Port POE 150W 1U',
    category: 'switch',
    heightU: 1,
    description: '24-port PoE switch with 150W budget.',
    ports: 24,
    poeBudgetW: 150,
    switchLayer: 2
  },
  {
    id: 'sw-24-poe-300',
    name: '24 Port POE 300W 1U',
    category: 'switch',
    heightU: 1,
    description: '24-port PoE switch with 300W budget.',
    ports: 24,
    poeBudgetW: 300,
    switchLayer: 2
  },
  {
    id: 'sw-24-poe-400',
    name: '24 Port POE 400W 1U',
    category: 'switch',
    heightU: 1,
    description: '24-port PoE switch with 400W budget.',
    ports: 24,
    poeBudgetW: 400,
    switchLayer: 2
  },
  {
    id: 'sw-48-poe-370',
    name: '48 Port POE 370W 1U',
    category: 'switch',
    heightU: 1,
    description: '48-port PoE switch with 370W budget.',
    ports: 48,
    poeBudgetW: 370,
    switchLayer: 2
  },
  {
    id: 'sw-48-poe-400',
    name: '48 Port POE 400W 1U',
    category: 'switch',
    heightU: 1,
    description: '48-port PoE switch with 400W budget.',
    ports: 48,
    poeBudgetW: 400,
    switchLayer: 2
  },
  {
    id: 'sw-48-poe-600',
    name: '48 Port POE 600W 1U',
    category: 'switch',
    heightU: 1,
    description: '48-port PoE switch with 600W budget.',
    ports: 48,
    poeBudgetW: 600,
    switchLayer: 2
  },
  {
    id: 'sw-48-poe-740',
    name: '48 Port POE 740W 1U',
    category: 'switch',
    heightU: 1,
    description: '48-port PoE switch with 740W budget.',
    ports: 48,
    poeBudgetW: 740,
    switchLayer: 2
  },
  {
    id: 'pp-12-1u',
    name: '12 Port 1U',
    category: 'patch-panel',
    heightU: 1,
    description: '12-port patch panel.',
    ports: 12
  },
  {
    id: 'pp-24-1u',
    name: '24 Port 1U',
    category: 'patch-panel',
    heightU: 1,
    description: '24-port patch panel.',
    ports: 24
  },
  {
    id: 'pp-48-2u',
    name: '48 Port 2U',
    category: 'patch-panel',
    heightU: 2,
    description: '48-port patch panel.',
    ports: 48
  },
  {
    id: 'fw-branch',
    name: 'Branch Firewall',
    category: 'firewall',
    heightU: 1,
    description: 'Compact appliance for edge security and VPN termination.',
    ports: 8
  },
  {
    id: 'fw-ha',
    name: 'HA Firewall Appliance',
    category: 'firewall',
    heightU: 2,
    description: 'Higher throughput firewall for critical environments.',
    ports: 16
  },
  {
    id: 'ups-1u',
    name: 'UPS 1U',
    category: 'ups',
    heightU: 1,
    description: '1U UPS.'
  },
  {
    id: 'ups-2u',
    name: 'UPS 2U',
    category: 'ups',
    heightU: 2,
    description: '2U UPS.'
  },
  {
    id: 'ups-3u',
    name: 'UPS 3U',
    category: 'ups',
    heightU: 3,
    description: '3U UPS.'
  },
  {
    id: 'ups-4u',
    name: 'UPS 4U',
    category: 'ups',
    heightU: 4,
    description: '4U UPS.'
  },
  {
    id: 'srv-1u',
    name: 'Server 1U',
    category: 'server',
    heightU: 1,
    description: '1U server.',
    ports: 2
  },
  {
    id: 'srv-2u',
    name: 'Server 2U',
    category: 'server',
    heightU: 2,
    description: '2U server.',
    ports: 2
  },
  {
    id: 'srv-4u',
    name: 'Server 4U',
    category: 'server',
    heightU: 4,
    description: '4U server.',
    ports: 4
  },
  {
    id: 'srv-5u',
    name: 'Server 5U',
    category: 'server',
    heightU: 5,
    description: '5U server.',
    ports: 4
  }
];
