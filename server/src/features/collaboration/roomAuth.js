import { authenticateRequest, verifyWsTicket } from '../auth/index.js';
import { findProjectMembership, isValidUuid } from '../projects/index.js';

/**
 * Build canonical workspace room identifiers.
 */
export function getWorkspaceTreeRoomName(projectId) {
  return `workspace:${projectId}:tree`;
}

export function getWorkspaceFileRoomName(projectId, filePath) {
  return `workspace:${projectId}:file:${filePath}`;
}

/**
 * Parse and validate a collaborative room identifier:
 * - `workspace:<uuid>:tree` (shared Y.Map file tree)
 * - `workspace:<uuid>:file:<path>` (per-file Y.Text document)
 * Rejects malformed identifiers and path traversal sequences.
 */
export function parseWorkspaceRoomName(roomName) {
  if (typeof roomName !== 'string') return null;

  const treeMatch = /^workspace:([^:]+):tree$/.exec(roomName);
  if (treeMatch) {
    const [, projectId] = treeMatch;
    if (!isValidUuid(projectId)) return null;
    return { projectId, kind: 'tree', filePath: null };
  }

  const fileMatch = /^workspace:([^:]+):file:(.+)$/.exec(roomName);
  if (!fileMatch) return null;

  const [, projectId, filePath] = fileMatch;
  if (!isValidUuid(projectId)) return null;
  if (!filePath || filePath.includes('..') || filePath.includes('\\') || filePath.includes('\0')) {
    return null;
  }

  return { projectId, kind: 'file', filePath };
}

/**
 * Authorize a WebSocket upgrade request against workspace room membership.
 * Supports a short-lived project-scoped ticket or the HttpOnly session cookie,
 * and always re-verifies live membership in PostgreSQL so revoked users cannot join.
 */
export async function authorizeRoomUpgrade(request, url, roomName, prisma) {
  const parsed = parseWorkspaceRoomName(roomName);
  if (!parsed) {
    return { ok: false, status: 400, reason: 'Invalid workspace room format' };
  }

  const { projectId } = parsed;
  const ticket = url.searchParams.get('ticket');

  if (ticket) {
    const claims = verifyWsTicket(ticket);
    if (!claims) {
      return { ok: false, status: 401, reason: 'Invalid or expired WebSocket ticket' };
    }
    if (claims.projectId !== projectId) {
      return { ok: false, status: 403, reason: 'Ticket does not match requested workspace' };
    }

    const membership = await findProjectMembership(prisma, projectId, claims.sub);
    if (!membership) {
      return { ok: false, status: 403, reason: 'Workspace membership required' };
    }

    return {
      ok: true,
      authContext: {
        userId: claims.sub,
        username: claims.username || 'Collaborator',
        projectId,
        role: membership.role,
      },
    };
  }

  const user = await authenticateRequest(request, prisma);
  if (!user) {
    return { ok: false, status: 401, reason: 'Authentication required' };
  }

  const membership = await findProjectMembership(prisma, projectId, user.id);
  if (!membership) {
    return { ok: false, status: 403, reason: 'Workspace membership required' };
  }

  return {
    ok: true,
    authContext: {
      userId: user.id,
      username: user.username,
      projectId,
      role: membership.role,
    },
  };
}
