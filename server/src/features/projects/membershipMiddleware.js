export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

/**
 * Look up a user's ProjectMember row for a given projectId.
 */
export async function findProjectMembership(prisma, projectId, userId) {
  if (!isValidUuid(projectId) || !isValidUuid(userId)) {
    return null;
  }

  return prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });
}

/**
 * Express middleware enforcing that req.user is a member of project :id with an allowed role.
 */
export function createRequireProjectRole(prisma, allowedRoles = ['OWNER', 'EDITOR', 'VIEWER']) {
  return async function requireProjectRole(req, res, next) {
    try {
      const projectId = req.params?.id;
      if (!isValidUuid(projectId)) {
        return res.status(400).json({ error: 'Invalid project identifier' });
      }

      if (!req.user?.id) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const membership = await findProjectMembership(prisma, projectId, req.user.id);
      if (!membership) {
        return res.status(403).json({ error: 'You do not have access to this workspace' });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({ error: 'Insufficient permissions for this workspace action' });
      }

      req.membership = membership;
      return next();
    } catch (err) {
      console.error('[Projects] Membership check failed:', err);
      return res.status(500).json({ error: 'Failed to verify workspace membership' });
    }
  };
}
