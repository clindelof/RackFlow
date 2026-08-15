import { PortLinkCodecService } from './port-link-codec.service';

describe('PortLinkCodecService', () => {
  const service = new PortLinkCodecService();

  it('round-trips rack port links', () => {
    const value = service.encodeRackLinkAssignment(7, 18, 'back');
    expect(service.parseLinkAssignment(value)).toEqual({
      targetType: 'rack', targetItemId: 7, targetPort: 18, targetSide: 'back',
    });
  });

  it('round-trips room-scoped external links', () => {
    const value = service.encodeExternalLinkAssignment(3, 'room-a');
    expect(service.parseLinkAssignment(value)).toEqual({
      targetType: 'external', targetEndpointId: 3, targetRoomId: 'room-a',
    });
  });

  it('rejects malformed assignments', () => {
    expect(service.parseLinkAssignment('LINK:not-a-port')).toBeNull();
    expect(service.decodeEndpointValue('external:room:bad')).toBeNull();
  });
});
