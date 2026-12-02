import http from 'node:http';
import path from 'node:path';
import {
  roomManager as defaultRoomManager,
  getWorkspaceFileRoomName,
} from '../collaboration/index.js';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Manages isolated per-project preview HTTP servers on distinct loopback ports
 * so live web previews never share origin, cookies, or auth credentials with
 * the Next.js client (3000) or API/WebSocket gateway (5000).
 */
export class PreviewManager {
  constructor({ prisma, roomManager = defaultRoomManager, host = '127.0.0.1' } = {}) {
    if (!prisma) {
      throw new Error('PreviewManager requires a Prisma client');
    }
    this.prisma = prisma;
    this.roomManager = roomManager;
    this.host = host;
    this.previews = new Map(); // projectId -> { server, port, startedAt }
  }

  /**
   * Collect current project files, preferring live Y.Doc content when a room is open.
   */
  async loadWorkspaceFiles(projectId) {
    const dbFiles = await this.prisma.workspaceFile.findMany({
      where: { projectId },
    });

    const fileMap = new Map();
    for (const file of dbFiles) {
      const room = this.roomManager.getRoom(getWorkspaceFileRoomName(projectId, file.path));
      const content =
        room && !room.doc.isDestroyed ? room.doc.getText('monaco').toString() : file.content ?? '';
      fileMap.set(file.path, content);
    }
    return fileMap;
  }

  /**
   * Start (or return existing) isolated preview server for a project.
   */
  async startPreview(projectId) {
    const existing = this.previews.get(projectId);
    if (existing) {
      return {
        projectId,
        port: existing.port,
        previewUrl: `http://localhost:${existing.port}`,
        status: 'running',
        startedAt: existing.startedAt,
      };
    }

    const server = http.createServer(async (req, res) => {
      try {
        // Never expose editor auth cookies or API credentials to preview responses
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Cache-Control', 'no-store');

        const urlPath = (req.url || '/').split('?')[0];
        let relPath = urlPath.replace(/^\/+/, '');
        if (!relPath) relPath = 'index.html';

        // Reject path traversal
        if (relPath.includes('..') || relPath.includes('\\') || relPath.includes('\0')) {
          res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Invalid preview path');
          return;
        }

        const fileMap = await this.loadWorkspaceFiles(projectId);

        if (fileMap.has(relPath)) {
          const ext = path.posix.extname(relPath).toLowerCase();
          const mime = MIME_TYPES[ext] || 'text/plain; charset=utf-8';
          res.writeHead(200, { 'Content-Type': mime });
          res.end(fileMap.get(relPath));
          return;
        }

        // If requesting `/` and no index.html exists, render an isolated workspace index
        if (relPath === 'index.html') {
          const fileLinks = Array.from(fileMap.keys())
            .sort()
            .map((p) => `<li><a href="/${encodeURI(p)}">${escapeHtml(p)}</a></li>`)
            .join('\n');

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Sync-Craft Isolated Preview</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #09090b; color: #e4e4e7; padding: 24px; margin: 0; }
    h1 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; color: #a1a1aa; margin-bottom: 12px; }
    p { font-size: 12px; color: #71717a; }
    ul { list-style: none; padding: 0; margin-top: 16px; }
    li { margin: 6px 0; }
    a { color: #f4f4f5; text-decoration: none; font-size: 13px; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>Sync-Craft Isolated Preview</h1>
  <p>Add an <code>index.html</code> file to render a custom web page, or inspect workspace files below:</p>
  <ul>${fileLinks || '<li>No files in workspace.</li>'}</ul>
</body>
</html>`);
          return;
        }

        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Not Found: ${relPath}`);
      } catch (err) {
        console.error(`[PreviewManager] Request error for project ${projectId}:`, err);
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Preview server error');
      }
    });

    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, this.host, resolve);
    });

    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const startedAt = new Date().toISOString();

    this.previews.set(projectId, { server, port, startedAt });

    return {
      projectId,
      port,
      previewUrl: `http://localhost:${port}`,
      status: 'running',
      startedAt,
    };
  }

  /**
   * Stop an active preview server for a project.
   */
  async stopPreview(projectId) {
    const entry = this.previews.get(projectId);
    if (!entry) return false;
    this.previews.delete(projectId);
    await new Promise((resolve) => entry.server.close(resolve));
    return true;
  }

  /**
   * Get status of a project's preview server if running.
   */
  getPreview(projectId) {
    const entry = this.previews.get(projectId);
    if (!entry) return null;
    return {
      projectId,
      port: entry.port,
      previewUrl: `http://localhost:${entry.port}`,
      status: 'running',
      startedAt: entry.startedAt,
    };
  }

  /**
   * Stop all running preview servers (used on server shutdown / test cleanup).
   */
  async stopAll() {
    const ids = Array.from(this.previews.keys());
    await Promise.allSettled(ids.map((id) => this.stopPreview(id)));
  }
}
