import { Injectable } from '@angular/core';
import { CurrentAuthUser, RackflowLayoutSummary } from '../models/auth.models';
import { PersistedRackConfiguration } from '../models/persistence.models';
import { EquipmentTemplate } from '../models/rack-template.models';
import { EQUIPMENT_TEMPLATES } from '../data/rack-template.data';

export interface ApiProjectRecord {
  id: string;
  name: string;
  slug?: string;
  status?: string;
  site_id?: string | null;
}

export interface RackflowDesignResponse {
  project: ApiProjectRecord;
  layout: RackflowLayoutSummary | null;
  configuration: PersistedRackConfiguration;
}

/** Browser-only persistence boundary for the public RackFlow edition. */
@Injectable({ providedIn: 'root' })
export class DesignApiService {
  private readonly designKey = 'rackflow.public.design.v1';
  private readonly templateKey = 'rackflow.public.templates.v1';

  getAuthenticationRedirectUrl(): string { return '/'; }
  async checkAuthentication(): Promise<boolean> { return true; }
  async logout(): Promise<void> { return; }

  async getCurrentUser(): Promise<CurrentAuthUser> {
    return {
      id: 'local-user', email: 'local@example.invalid', full_name: 'Local Designer',
      status: 'active', is_platform_admin: true, session_id: 'local-session',
      memberships: [{
        id: 'local-membership', organization_id: 'local-workspace',
        organization_name: 'Local Workspace', organization_slug: 'local-workspace',
        organization_type: 'workspace', role: 'owner', status: 'active',
      }],
    };
  }

  async getProjectsForOrganization(_workspaceId: string): Promise<ApiProjectRecord[]> {
    return [{ id: 'rack-design', name: 'Rack Design', slug: 'rack-design', status: 'draft' }];
  }

  async getNetworkDesignForOrganization(
    _workspaceId: string, _projectId: string,
  ): Promise<RackflowDesignResponse> {
    const stored = this.readJson<PersistedRackConfiguration>(this.designKey);
    return {
      project: { id: 'rack-design', name: 'Rack Design', status: 'draft' },
      layout: stored ? this.createLayoutSummary() : null,
      configuration: stored ?? ({} as PersistedRackConfiguration),
    };
  }

  async saveNetworkDesignForOrganization(
    _workspaceId: string, _projectId: string, design: PersistedRackConfiguration,
  ): Promise<RackflowDesignResponse> {
    window.localStorage.setItem(this.designKey, JSON.stringify(design));
    return {
      project: { id: 'rack-design', name: 'Rack Design', status: 'draft' },
      layout: this.createLayoutSummary(), configuration: design,
    };
  }

  async getTemplates(): Promise<EquipmentTemplate[]> {
    return this.readJson<EquipmentTemplate[]>(this.templateKey) ?? [...EQUIPMENT_TEMPLATES];
  }

  async upsertAdminTemplate(template: EquipmentTemplate): Promise<EquipmentTemplate> {
    const templates = await this.getTemplates();
    const index = templates.findIndex((candidate) => candidate.id === template.id);
    const next = index >= 0
      ? templates.map((candidate, candidateIndex) => candidateIndex === index ? template : candidate)
      : [...templates, template];
    window.localStorage.setItem(this.templateKey, JSON.stringify(next));
    return template;
  }

  async deleteAdminTemplate(templateId: string): Promise<void> {
    const templates = (await this.getTemplates()).filter((template) => template.id !== templateId);
    window.localStorage.setItem(this.templateKey, JSON.stringify(templates));
  }

  private createLayoutSummary(): RackflowLayoutSummary {
    const timestamp = new Date().toISOString();
    return {
      id: 'local-layout', project_id: 'rack-design', site_id: null,
      name: 'Local Rack Design', slug: 'local-rack-design', status: 'saved locally',
      active_version_id: 'local-version', active_version_number: 1,
      active_version_status: 'browser storage', created_at: timestamp, updated_at: timestamp,
    };
  }

  private readJson<T>(key: string): T | null {
    try {
      const value = window.localStorage.getItem(key);
      return value ? JSON.parse(value) as T : null;
    } catch {
      return null;
    }
  }
}
