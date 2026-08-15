import { Injectable } from '@angular/core';

interface DraftWithId {
  draftId: number;
}

@Injectable({ providedIn: 'root' })
export class BulkEndpointUiStateService {
  buildDraftsFromEndpoints<Endpoint extends { id: number }, Draft extends DraftWithId>(params: {
    endpoints: Endpoint[];
    nextDraftId: number;
    mapEndpointToDraft: (endpoint: Endpoint, draftId: number) => Omit<Draft, 'draftId'>;
  }): { drafts: Draft[]; nextDraftId: number } {
    const sorted = params.endpoints.slice().sort((a, b) => a.id - b.id);
    let nextDraftId = params.nextDraftId;
    const drafts = sorted.map((endpoint) => {
      const draftId = nextDraftId++;
      return {
        draftId,
        ...params.mapEndpointToDraft(endpoint, draftId)
      } as Draft;
    });
    return { drafts, nextDraftId };
  }

  addDraft<Draft extends DraftWithId>(params: {
    drafts: Draft[];
    nextDraftId: number;
    createDraft: () => Omit<Draft, 'draftId'>;
  }): { drafts: Draft[]; nextDraftId: number } {
    const draftId = params.nextDraftId;
    return {
      drafts: [
        ...params.drafts,
        {
          draftId,
          ...params.createDraft()
        } as Draft
      ],
      nextDraftId: draftId + 1
    };
  }

  removeDraft<Draft extends DraftWithId>(drafts: Draft[], draftId: number): Draft[] {
    return drafts.filter((draft) => draft.draftId !== draftId);
  }

  getTrackByDraftId(_index: number, draft: DraftWithId): number {
    return draft.draftId;
  }
}
