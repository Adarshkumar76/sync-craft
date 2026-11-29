import express from 'express';
import { createRequireAuth } from '../auth/index.js';

class InviteClaimError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Express router for inspecting and claiming workspace invite tokens.
 */
export function createInviteRouter(prisma) {
  const router = express.Router();
  const requireAuth = createRequireAuth(prisma);

  // Public invite preview: reveals only non-sensitive workspace metadata
  router.get('/:token', async (req, res) => {
    try {
      const token = req.params.token;
      // base64url charset only: A-Z a-z 0-9 - _  (length 24-128)
      if (!token || !/^[A-Za-z0-9_-]{8,128}$/.test(token)) {
        return res.status(400).json({ error: 'Invalid invite token' });
      }

      const invite = await prisma.projectInvite.findUnique({
        where: { token },
        include: {
          project: {
            select: { id: true, name: true, templateType: true },
          },
          createdBy: {
            select: { username: true },
          },
        },
      });

      if (!invite) {
        return res.status(404).json({ error: 'Invite link not found' });
      }

      const now = new Date();
      const isExpired = Boolean(invite.expiresAt && invite.expiresAt <= now);
      const isExhausted = invite.maxUses !== null && invite.usedCount >= invite.maxUses;

      return res.status(200).json({
        invite: {
          projectId: invite.project.id,
          projectName: invite.project.name,
          templateType: invite.project.templateType,
          role: invite.role,
          invitedBy: invite.createdBy.username,
          expiresAt: invite.expiresAt,
          maxUses: invite.maxUses,
          usedCount: invite.usedCount,
          isExpired,
          isExhausted,
          isValid: !isExpired && !isExhausted,
        },
      });
    } catch (err) {
      console.error('[Invites] Preview error:', err);
      return res.status(500).json({ error: 'Failed to inspect invite token' });
    }
  });

  // Authenticated atomic claim: binds collaborator to ProjectMember
  router.post('/:token/claim', requireAuth, async (req, res) => {
    try {
      const token = req.params.token;
      // base64url charset only: A-Z a-z 0-9 - _  (length 8-128)
      if (!token || !/^[A-Za-z0-9_-]{8,128}$/.test(token)) {
        return res.status(400).json({ error: 'Invalid invite token' });
      }

      const result = await prisma.$transaction(async (tx) => {
        const invite = await tx.projectInvite.findUnique({
          where: { token },
        });

        if (!invite) {
          throw new InviteClaimError(404, 'Invite link not found');
        }

        if (invite.expiresAt && invite.expiresAt <= new Date()) {
          throw new InviteClaimError(410, 'Invite link has expired');
        }

        // Preserve existing membership (e.g., never downgrade OWNER or consume a claim twice)
        const existingMember = await tx.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: invite.projectId,
              userId: req.user.id,
            },
          },
        });

        if (existingMember) {
          return {
            projectId: invite.projectId,
            role: existingMember.role,
            alreadyMember: true,
          };
        }

        if (invite.maxUses !== null) {
          const updated = await tx.projectInvite.updateMany({
            where: {
              id: invite.id,
              usedCount: { lt: invite.maxUses },
            },
            data: {
              usedCount: { increment: 1 },
            },
          });
          if (updated.count === 0) {
            throw new InviteClaimError(409, 'Invite link has reached its maximum uses');
          }
        } else {
          await tx.projectInvite.update({
            where: { id: invite.id },
            data: { usedCount: { increment: 1 } },
          });
        }

        const member = await tx.projectMember.create({
          data: {
            projectId: invite.projectId,
            userId: req.user.id,
            role: invite.role,
          },
        });

        return {
          projectId: invite.projectId,
          role: member.role,
          alreadyMember: false,
        };
      });

      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof InviteClaimError) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error('[Invites] Claim error:', err);
      return res.status(500).json({ error: 'Failed to claim invite' });
    }
  });

  return router;
}
