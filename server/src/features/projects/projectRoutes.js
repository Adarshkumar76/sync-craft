import crypto from 'node:crypto';
import express from 'express';
import { createRequireAuth, signWsTicket } from '../auth/index.js';
import { createRequireProjectRole } from './membershipMiddleware.js';
import { getTemplateFiles, VALID_TEMPLATE_TYPES } from './templates.js';
import { createFileRouter } from './fileRoutes.js';

const INVITE_ROLES = new Set(['EDITOR', 'VIEWER']);

/**
 * Express router for user-scoped project CRUD, WS ticket issuance, and owner-scoped invites.
 */
export function createProjectRouter(prisma, { roomManager } = {}) {
  const router = express.Router();
  const requireAuth = createRequireAuth(prisma);
  const requireMember = createRequireProjectRole(prisma, ['OWNER', 'EDITOR', 'VIEWER']);
  const requireOwner = createRequireProjectRole(prisma, ['OWNER']);

  router.use(requireAuth);

  // List only projects owned by or explicitly shared with the authenticated user
  router.get('/', async (req, res) => {
    try {
      const userId = req.user.id;
      const projects = await prisma.project.findMany({
        where: {
          members: {
            some: { userId },
          },
        },
        include: {
          createdBy: {
            select: { id: true, username: true },
          },
          members: {
            where: { userId },
            select: { role: true, joinedAt: true },
          },
          _count: {
            select: { files: true, members: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const owned = [];
      const shared = [];

      for (const project of projects) {
        const entry = {
          id: project.id,
          name: project.name,
          templateType: project.templateType,
          createdAt: project.createdAt,
          createdBy: project.createdBy,
          role: project.members[0]?.role || 'VIEWER',
          joinedAt: project.members[0]?.joinedAt || project.createdAt,
          fileCount: project._count?.files ?? 0,
          memberCount: project._count?.members ?? 1,
        };

        if (project.createdById === userId) {
          owned.push(entry);
        } else {
          shared.push(entry);
        }
      }

      return res.status(200).json({ owned, shared });
    } catch (err) {
      console.error('[Projects] List error:', err);
      return res.status(500).json({ error: 'Failed to load projects' });
    }
  });

  // Create a new project owned by the current user
  router.post('/', async (req, res) => {
    try {
      const rawName = req.body?.name;
      // Strip control characters / zero-width chars before trimming
      const name =
        typeof rawName === 'string'
          ? rawName.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '').trim()
          : '';
      const templateType = req.body?.templateType || 'PYTHON_PROJECT';

      if (!name || name.length > 100) {
        return res.status(400).json({ error: 'Project name must be between 1 and 100 characters' });
      }
      if (!VALID_TEMPLATE_TYPES.has(templateType)) {
        return res.status(400).json({ error: 'Invalid project template type' });
      }

      const starterFiles = getTemplateFiles(templateType);

      const created = await prisma.$transaction(async (tx) => {
        const project = await tx.project.create({
          data: {
            name,
            templateType,
            createdById: req.user.id,
          },
        });

        await tx.projectMember.create({
          data: {
            projectId: project.id,
            userId: req.user.id,
            role: 'OWNER',
          },
        });

        for (const file of starterFiles) {
          await tx.workspaceFile.create({
            data: {
              projectId: project.id,
              name: file.name,
              path: file.path,
              content: file.content,
            },
          });
        }

        return project;
      });

      return res.status(201).json({
        project: {
          id: created.id,
          name: created.name,
          templateType: created.templateType,
          createdAt: created.createdAt,
          role: 'OWNER',
        },
      });
    } catch (err) {
      console.error('[Projects] Create error:', err);
      return res.status(500).json({ error: 'Failed to create project' });
    }
  });

  // Get workspace details and files (strictly limited to project members)
  router.get('/:id', requireMember, async (req, res) => {
    try {
      const project = await prisma.project.findUnique({
        where: { id: req.params.id },
        include: {
          createdBy: {
            select: { id: true, username: true },
          },
          files: {
            select: {
              id: true,
              name: true,
              path: true,
              content: true,
              updatedAt: true,
            },
            orderBy: { path: 'asc' },
          },
          members: {
            select: {
              role: true,
              joinedAt: true,
              user: {
                select: { id: true, username: true },
              },
            },
            orderBy: { joinedAt: 'asc' },
          },
        },
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      return res.status(200).json({
        project: {
          id: project.id,
          name: project.name,
          templateType: project.templateType,
          createdAt: project.createdAt,
          createdBy: project.createdBy,
          currentUserRole: req.membership.role,
          files: project.files,
          members: project.members.map((m) => ({
            id: m.user.id,
            username: m.user.username,
            role: m.role,
            joinedAt: m.joinedAt,
          })),
        },
      });
    } catch (err) {
      console.error('[Projects] Fetch error:', err);
      return res.status(500).json({ error: 'Failed to load workspace' });
    }
  });

  // Delete a project (OWNER only)
  router.delete('/:id', requireOwner, async (req, res) => {
    try {
      await prisma.project.delete({
        where: { id: req.params.id },
      });
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[Projects] Delete error:', err);
      return res.status(500).json({ error: 'Failed to delete project' });
    }
  });

  // Issue a short-lived WebSocket room ticket scoped to this verified member and project
  router.post('/:id/ws-ticket', requireMember, (req, res) => {
    const ticket = signWsTicket({
      userId: req.user.id,
      username: req.user.username,
      projectId: req.params.id,
      role: req.membership.role,
    });
    return res.status(200).json({
      ticket,
      role: req.membership.role,
      expiresIn: 60,
    });
  });

  // List active invites for a project (OWNER only)
  router.get('/:id/invites', requireOwner, async (req, res) => {
    try {
      const invites = await prisma.projectInvite.findMany({
        where: { projectId: req.params.id },
        select: {
          id: true,
          token: true,
          role: true,
          expiresAt: true,
          maxUses: true,
          usedCount: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      return res.status(200).json({ invites });
    } catch (err) {
      console.error('[Projects] List invites error:', err);
      return res.status(500).json({ error: 'Failed to list project invites' });
    }
  });

  // Generate a cryptographically random invite link (OWNER only; EDITOR or VIEWER role)
  router.post('/:id/invites', requireOwner, async (req, res) => {
    try {
      const role = req.body?.role || 'EDITOR';
      if (!INVITE_ROLES.has(role)) {
        return res.status(400).json({ error: 'Invite role must be EDITOR or VIEWER' });
      }

      let expiresAt = null;
      if (req.body?.expiresInHours !== undefined && req.body?.expiresInHours !== null) {
        const hours = Number(req.body.expiresInHours);
        if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * 30) {
          return res.status(400).json({ error: 'expiresInHours must be between 1 and 720' });
        }
        expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
      }

      let maxUses = null;
      if (req.body?.maxUses !== undefined && req.body?.maxUses !== null) {
        const parsedMax = Number(req.body.maxUses);
        if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 1000) {
          return res.status(400).json({ error: 'maxUses must be an integer between 1 and 1000' });
        }
        maxUses = parsedMax;
      }

      const token = crypto.randomBytes(24).toString('base64url');
      const invite = await prisma.projectInvite.create({
        data: {
          token,
          projectId: req.params.id,
          role,
          createdById: req.user.id,
          expiresAt,
          maxUses,
        },
        select: {
          id: true,
          token: true,
          projectId: true,
          role: true,
          expiresAt: true,
          maxUses: true,
          usedCount: true,
          createdAt: true,
        },
      });

      return res.status(201).json({ invite });
    } catch (err) {
      console.error('[Projects] Create invite error:', err);
      return res.status(500).json({ error: 'Failed to create invite link' });
    }
  });

  router.use('/:id/files', createFileRouter(prisma, { roomManager }));

  return router;
}
