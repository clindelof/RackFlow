export interface AuthorizedClient {
  id: string;
  name: string;
  orgId?: string;
  scope: 'client' | 'organization';
  selectionKey: string;
}

export interface AuthorizedOrganization {
  id: string;
  name: string;
  slug?: string;
  role?: string;
}

export interface AuthorizedProject {
  id: string;
  name: string;
  slug?: string;
  status?: string;
  site_id?: string | null;
}

export interface AuthMembership {
  id: string;
  organization_id: string;
  organization_name: string;
  organization_slug: string;
  organization_type: string;
  role: string;
  status: string;
}

export interface CurrentAuthUser {
  id: string;
  email: string;
  full_name: string;
  status: string;
  is_platform_admin: boolean;
  session_id: string;
  memberships: AuthMembership[];
}

export interface RackflowLayoutSummary {
  id: string;
  project_id: string;
  site_id: string | null;
  name: string;
  slug: string;
  status: string;
  active_version_id: string | null;
  active_version_number: number | null;
  active_version_status: string | null;
  created_at: string;
  updated_at: string;
}
