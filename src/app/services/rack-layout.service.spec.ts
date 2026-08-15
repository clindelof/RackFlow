import { RackLayoutService } from './rack-layout.service';

describe('RackLayoutService', () => {
  const service = new RackLayoutService();
  const templates: Record<string, { heightU: number }> = {
    switch: { heightU: 1 }, server: { heightU: 2 }, ups: { heightU: 3 },
  };
  const template = (id: string) => templates[id] ?? null;

  it('rejects placements that overlap occupied rack units', () => {
    const items = [{ templateId: 'server', startUnit: 10 }];
    expect(service.canPlaceTemplateAtUnitInItems(items, templates['switch'], 9, 12, template)).toBeFalse();
    expect(service.canPlaceTemplateAtUnitInItems(items, templates['switch'], 8, 12, template)).toBeTrue();
  });

  it('packs equipment from the top of a resized rack', () => {
    const items = [
      { id: 1, templateId: 'switch', startUnit: 20 },
      { id: 2, templateId: 'server', startUnit: 15 },
    ];
    expect(service.rearrangeItemsForRackSize(items, 12, template)).toEqual([
      { id: 1, templateId: 'switch', startUnit: 12 },
      { id: 2, templateId: 'server', startUnit: 11 },
    ]);
  });

  it('returns null when equipment cannot fit', () => {
    const items = Array.from({ length: 5 }, (_, id) => ({ id, templateId: 'ups', startUnit: 12 - id }));
    expect(service.rearrangeItemsForRackSize(items, 12, template)).toBeNull();
  });
});
