import { Injectable, inject } from '@angular/core';
import { AuthorizedClient, AuthorizedOrganization, AuthorizedProject, CurrentAuthUser, RackflowLayoutSummary } from '../models/auth.models';
import { PersistedRackConfiguration } from '../models/persistence.models';
import { ToastKind } from '../models/ui.models';
import { DesignApiService, RackflowDesignResponse } from './design-api.service';

interface ScopeFacadeCallbacks {
  hydrateState: () => void;
  clearCurrentDesignState: () => void;
  applyConfiguration: (config: Partial<PersistedRackConfiguration>) => void;
  persistState: (force?: boolean) => void;
  pushToast: (message: string, kind: ToastKind) => void;
  buildPersistedConfiguration: () => PersistedRackConfiguration;
}

@Injectable({ providedIn: 'root' })
export class ScopeFacadeService {
  private readonly designApi = inject(DesignApiService);

  authState: 'checking' | 'authorized' | 'redirecting' = 'checking';
  isAdminUser = false;
  currentOrganization: AuthorizedOrganization | null = null;
  authorizedClients: AuthorizedClient[] = [];
  authorizedProjects: AuthorizedProject[] = [];
  selectedClientId: string | null = null;
  selectedProjectId: string | null = null;
  isLoadingClients = false;
  isLoadingProjects = false;
  isSavingNetworkDesign = false;
  permissionLoadError: string | null = null;
  currentUser: CurrentAuthUser | null = null;
  currentLayout: RackflowLayoutSummary | null = null;

  private activeNetworkDesignRequestId = 0;

  async initializeApp(callbacks: ScopeFacadeCallbacks): Promise<void> {
    try {
      const authenticated = await this.designApi.checkAuthentication();
      if (!authenticated) {
        this.redirectToAuthenticationCheck();
        return;
      }

      this.currentUser = await this.designApi.getCurrentUser();
      this.isAdminUser = this.currentUser.is_platform_admin;
      this.authState = 'authorized';
      callbacks.hydrateState();

      await this.loadAuthorizedClients(callbacks);
    } catch {
      this.redirectToAuthenticationCheck();
    } finally {
      // Safety net: never leave the shell in perpetual "Checking authentication..."
      if (this.authState === 'checking') {
        this.redirectToAuthenticationCheck();
      }
    }
  }

  async onScopeSelectionChange(rawClientId: string | number | null, callbacks: ScopeFacadeCallbacks): Promise<void> {
    const parsed = String(rawClientId ?? '').trim();
    const scopeChanged = parsed !== (this.selectedClientId ?? '');
    this.activeNetworkDesignRequestId += 1;

    if (scopeChanged) {
      callbacks.clearCurrentDesignState();
    }

    if (!parsed) {
      this.selectedClientId = null;
      this.selectedProjectId = null;
      this.authorizedProjects = [];
      this.currentLayout = null;
      return;
    }

    const selectedScope = this.authorizedClients.find((candidate) => candidate.selectionKey === parsed) ?? null;
    if (!selectedScope) {
      this.selectedClientId = null;
      this.selectedProjectId = null;
      this.authorizedProjects = [];
      this.currentLayout = null;
      return;
    }

    this.selectedClientId = selectedScope.selectionKey;
    this.selectedProjectId = null;
    this.currentOrganization = {
      id: selectedScope.id,
      name: selectedScope.name.replace(/\s+\([^)]*\)\s*$/, ''),
      role:
        this.currentUser?.memberships.find((membership) => membership.organization_id === selectedScope.id)?.role
    };

    await this.loadProjectsForOrganization(selectedScope.id, callbacks);
  }

  async onProjectSelectionChange(rawProjectId: string | number | null, callbacks: ScopeFacadeCallbacks): Promise<void> {
    const parsed = String(rawProjectId ?? '').trim();
    this.selectedProjectId = parsed || null;
    this.activeNetworkDesignRequestId += 1;

    if (!this.selectedClientId || !this.selectedProjectId) {
      this.currentLayout = null;
      return;
    }

    const selectedScope = this.getSelectedScopeOption();
    if (!selectedScope) {
      return;
    }

    await this.loadOrganizationNetworkDesign(selectedScope.id, this.selectedProjectId, callbacks);
  }

  async saveNetworkDesign(callbacks: ScopeFacadeCallbacks): Promise<void> {
    if (!this.selectedClientId || !this.selectedProjectId || this.isSavingNetworkDesign) {
      return;
    }

    const selectedScope = this.getSelectedScopeOption();
    if (!selectedScope) {
      return;
    }

    const design = callbacks.buildPersistedConfiguration();
    this.isSavingNetworkDesign = true;
    this.permissionLoadError = null;

    try {
      const response = await this.designApi.saveNetworkDesignForOrganization(selectedScope.id, this.selectedProjectId, design);
      this.currentLayout = response.layout;
      callbacks.pushToast('Network design saved.', 'success');
    } catch {
      this.permissionLoadError = 'Unable to save network design for selected project.';
      callbacks.pushToast('Failed to save network design.', 'error');
    } finally {
      this.isSavingNetworkDesign = false;
    }
  }

  async logout(): Promise<void> {
    try {
      await this.designApi.logout();
    } catch {
      // Still continue to the auth redirect path to clear client state.
    } finally {
      this.redirectToAuthenticationCheck();
    }
  }

  private async loadAuthorizedClients(callbacks: ScopeFacadeCallbacks): Promise<void> {
    this.isLoadingClients = true;
    this.permissionLoadError = null;

    try {
      const memberships = this.currentUser?.memberships ?? [];
      this.authorizedClients = memberships.map((membership) => ({
        id: membership.organization_id,
        name: `${membership.organization_name} (${membership.role})`,
        orgId: membership.organization_id,
        scope: 'organization' as const,
        selectionKey: `organization:${membership.organization_id}`
      }));
      this.currentOrganization = memberships.length > 0
        ? {
            id: memberships[0].organization_id,
            name: memberships[0].organization_name,
            slug: memberships[0].organization_slug,
            role: memberships[0].role
          }
        : null;

      if (this.authorizedClients.length === 0) {
        this.selectedClientId = null;
        this.selectedProjectId = null;
        this.authorizedProjects = [];
        this.currentLayout = null;
        return;
      }

      const firstOption = this.authorizedClients[0];
      this.selectedClientId = firstOption.selectionKey;
      await this.loadProjectsForOrganization(firstOption.id, callbacks);
    } catch {
      this.permissionLoadError = 'Unable to load authorized organizations from auth memberships.';
      this.authorizedClients = [];
      this.authorizedProjects = [];
      this.selectedClientId = null;
      this.selectedProjectId = null;
      this.currentLayout = null;
    } finally {
      this.isLoadingClients = false;
    }
  }

  private async loadProjectsForOrganization(orgId: string, callbacks: ScopeFacadeCallbacks): Promise<void> {
    this.isLoadingProjects = true;
    this.permissionLoadError = null;

    try {
      this.authorizedProjects = await this.designApi.getProjectsForOrganization(orgId);
      this.selectedProjectId = this.authorizedProjects.length > 0 ? this.authorizedProjects[0].id : null;
      this.currentLayout = null;
      if (this.selectedProjectId) {
        void this.loadOrganizationNetworkDesign(orgId, this.selectedProjectId, callbacks);
      }
    } catch {
      this.permissionLoadError = 'Unable to load projects for selected organization.';
      this.authorizedProjects = [];
      this.selectedProjectId = null;
      this.currentLayout = null;
    } finally {
      this.isLoadingProjects = false;
    }
  }

  private async loadOrganizationNetworkDesign(orgId: string, projectId: string, callbacks: ScopeFacadeCallbacks): Promise<void> {
    const requestId = ++this.activeNetworkDesignRequestId;

    try {
      const response = await this.designApi.getNetworkDesignForOrganization(orgId, projectId);
      if (requestId !== this.activeNetworkDesignRequestId) {
        return;
      }

      this.applyNetworkDesignResponse(response, callbacks);
      this.permissionLoadError = null;
      callbacks.pushToast(this.currentLayout ? 'Loaded RackFlow layout.' : 'Loaded RackFlow project workspace.', 'success');
      callbacks.persistState(true);
    } catch {
      if (requestId !== this.activeNetworkDesignRequestId) {
        return;
      }
      this.currentLayout = null;
      this.permissionLoadError = 'Unable to load network design for selected organization project.';
    }
  }

  private applyNetworkDesignResponse(
    response: RackflowDesignResponse,
    callbacks: ScopeFacadeCallbacks,
  ): void {
    this.currentLayout = response.layout;
    callbacks.applyConfiguration(response.configuration as Partial<PersistedRackConfiguration>);
  }

  private getSelectedScopeOption(): AuthorizedClient | null {
    if (!this.selectedClientId) {
      return null;
    }

    return this.authorizedClients.find((candidate) => candidate.selectionKey === this.selectedClientId) ?? null;
  }

  private redirectToAuthenticationCheck(): void {
    this.authState = 'redirecting';
    if (typeof window === 'undefined') {
      return;
    }
    window.location.assign(this.designApi.getAuthenticationRedirectUrl());
  }
}
