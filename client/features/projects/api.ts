import { apiRequest } from '@/features/auth';

export type ProjectRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type TemplateType = 'BLANK' | 'SINGLE_SCRIPT' | 'NODE_FULLSTACK' | 'PYTHON_PROJECT';

export interface ProjectSummary {
  id: string;
  name: string;
  templateType: TemplateType;
  createdAt: string;
  createdBy: { id: string; username: string };
  role: ProjectRole;
  joinedAt: string;
  fileCount: number;
  memberCount: number;
}

export interface ProjectFileRecord {
  id: string;
  name: string;
  path: string;
  content: string;
  updatedAt: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  templateType: TemplateType;
  createdAt: string;
  createdBy: { id: string; username: string };
  currentUserRole: ProjectRole;
  files: ProjectFileRecord[];
  members: Array<{
    id: string;
    username: string;
    role: ProjectRole;
    joinedAt: string;
  }>;
}

export interface ProjectInviteSummary {
  id: string;
  token: string;
  role: 'EDITOR' | 'VIEWER';
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  createdAt: string;
}

export interface InvitePreview {
  projectId: string;
  projectName: string;
  templateType: TemplateType;
  role: ProjectRole;
  invitedBy: string;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  isExpired: boolean;
  isExhausted: boolean;
  isValid: boolean;
}

export function extractInviteToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  const match = /\/invite\/([^/?#]+)/i.exec(trimmed);
  return match ? decodeURIComponent(match[1]) : trimmed;
}

export async function listProjects(): Promise<{ owned: ProjectSummary[]; shared: ProjectSummary[] }> {
  return apiRequest<{ owned: ProjectSummary[]; shared: ProjectSummary[] }>('/api/projects');
}

export async function createProject(payload: {
  name: string;
  templateType: TemplateType;
}): Promise<{ project: { id: string; name: string; templateType: TemplateType; role: ProjectRole } }> {
  return apiRequest('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getProject(projectId: string): Promise<ProjectDetail> {
  const res = await apiRequest<{ project: ProjectDetail }>(`/api/projects/${encodeURIComponent(projectId)}`);
  return res.project;
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
  });
}

export async function requestWsTicket(projectId: string): Promise<{
  ticket: string;
  role: ProjectRole;
  expiresIn: number;
}> {
  return apiRequest(`/api/projects/${encodeURIComponent(projectId)}/ws-ticket`, {
    method: 'POST',
  });
}

export async function listProjectInvites(projectId: string): Promise<ProjectInviteSummary[]> {
  const res = await apiRequest<{ invites: ProjectInviteSummary[] }>(
    `/api/projects/${encodeURIComponent(projectId)}/invites`
  );
  return res.invites;
}

export async function createProjectInvite(
  projectId: string,
  payload: { role: 'EDITOR' | 'VIEWER'; expiresInHours?: number | null; maxUses?: number | null }
): Promise<ProjectInviteSummary> {
  const res = await apiRequest<{ invite: ProjectInviteSummary }>(
    `/api/projects/${encodeURIComponent(projectId)}/invites`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.invite;
}

export async function previewInvite(token: string): Promise<InvitePreview> {
  const res = await apiRequest<{ invite: InvitePreview }>(`/api/invites/${encodeURIComponent(token)}`);
  return res.invite;
}

export async function claimInvite(token: string): Promise<{
  projectId: string;
  role: ProjectRole;
  alreadyMember: boolean;
}> {
  return apiRequest(`/api/invites/${encodeURIComponent(token)}/claim`, {
    method: 'POST',
  });
}

export async function createProjectFile(
  projectId: string,
  payload: { path: string; content?: string }
): Promise<ProjectFileRecord> {
  const res = await apiRequest<{ file: ProjectFileRecord }>(
    `/api/projects/${encodeURIComponent(projectId)}/files`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.file;
}

export async function renameProjectFile(
  projectId: string,
  payload: { oldPath: string; newPath: string }
): Promise<ProjectFileRecord> {
  const res = await apiRequest<{ file: ProjectFileRecord }>(
    `/api/projects/${encodeURIComponent(projectId)}/files`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return res.file;
}

export async function deleteProjectFile(projectId: string, path: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/files`,
    {
      method: 'DELETE',
      body: JSON.stringify({ path }),
    }
  );
}

export interface ProjectPreviewInfo {
  projectId: string;
  port: number;
  previewUrl: string;
  status: 'running';
  startedAt: string;
}

export async function startProjectPreview(projectId: string): Promise<ProjectPreviewInfo> {
  const res = await apiRequest<{ preview: ProjectPreviewInfo }>(
    `/api/projects/${encodeURIComponent(projectId)}/preview/start`,
    {
      method: 'POST',
    }
  );
  return res.preview;
}

export async function stopProjectPreview(projectId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/preview/stop`,
    {
      method: 'POST',
    }
  );
}
