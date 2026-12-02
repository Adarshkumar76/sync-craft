import express from 'express';
import { createRequireAuth } from '../auth/index.js';
import { createRequireProjectRole } from '../projects/membershipMiddleware.js';

/**
 * Express router for isolated Live Web Preview lifecycle (`/api/projects/:id/preview`).
 */
export function createPreviewRouter(prisma, previewManager) {
  const router = express.Router({ mergeParams: true });
  const requireAuth = createRequireAuth(prisma);
  const requireMember = createRequireProjectRole(prisma, ['OWNER', 'EDITOR', 'VIEWER']);

  router.use(requireAuth);

  router.get('/', requireMember, (req, res) => {
    const preview = previewManager.getPreview(req.params.id);
    return res.status(200).json({ preview });
  });

  router.post('/start', requireMember, async (req, res) => {
    try {
      const preview = await previewManager.startPreview(req.params.id);
      return res.status(200).json({ preview });
    } catch (err) {
      console.error('[Preview] Start error:', err);
      return res.status(500).json({ error: 'Failed to start live preview' });
    }
  });

  router.post('/stop', requireMember, async (req, res) => {
    try {
      const stopped = await previewManager.stopPreview(req.params.id);
      return res.status(200).json({ ok: true, stopped });
    } catch (err) {
      console.error('[Preview] Stop error:', err);
      return res.status(500).json({ error: 'Failed to stop live preview' });
    }
  });

  return router;
}
