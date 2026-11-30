import crypto from 'node:crypto';

function clone(obj) {
  return obj === null || obj === undefined ? obj : structuredClone(obj);
}

/**
 * Lightweight in-memory Prisma-compatible mock for deterministic CI test suites
 * without requiring a live PostgreSQL server.
 */
export function createInMemoryPrisma() {
  const state = {
    users: [],
    projects: [],
    projectMembers: [],
    projectInvites: [],
    workspaceFiles: [],
  };

  function matchesWhere(row, where) {
    if (!where) return true;
    for (const [key, val] of Object.entries(where)) {
      if (key === 'OR' && Array.isArray(val)) {
        if (!val.some((clause) => matchesWhere(row, clause))) return false;
        continue;
      }
      if (key === 'members' && val?.some) {
        const hasMember = state.projectMembers.some(
          (m) => m.projectId === row.id && matchesWhere(m, val.some)
        );
        if (!hasMember) return false;
        continue;
      }
      if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        if ('lt' in val) {
          if (!(row[key] < val.lt)) return false;
          continue;
        }
      }
      if (row[key] !== val) return false;
    }
    return true;
  }

  function applySelect(row, select) {
    if (!select) return clone(row);
    const out = {};
    for (const [k, v] of Object.entries(select)) {
      if (v === true) out[k] = clone(row[k]);
    }
    return out;
  }

  const client = {
    user: {
      async findUnique({ where, select }) {
        const found = state.users.find((u) => matchesWhere(u, where));
        return found ? applySelect(found, select) : null;
      },
      async findFirst({ where, select }) {
        const found = state.users.find((u) => matchesWhere(u, where));
        return found ? applySelect(found, select) : null;
      },
      async create({ data }) {
        const existing = state.users.find(
          (u) => u.email === data.email || u.username === data.username
        );
        if (existing) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
        const now = new Date();
        const user = {
          id: data.id || crypto.randomUUID(),
          email: data.email,
          username: data.username,
          passwordHash: data.passwordHash,
          createdAt: now,
          updatedAt: now,
        };
        state.users.push(user);
        return clone(user);
      },
      async delete({ where }) {
        const idx = state.users.findIndex((u) => matchesWhere(u, where));
        if (idx === -1) throw new Error('Not found');
        const [removed] = state.users.splice(idx, 1);
        return clone(removed);
      },
    },

    project: {
      async findMany({ where, include }) {
        const list = state.projects
          .filter((p) => matchesWhere(p, where))
          .sort((a, b) => b.createdAt - a.createdAt);

        return list.map((p) => {
          const out = clone(p);
          if (include?.createdBy) {
            const owner = state.users.find((u) => u.id === p.createdById);
            out.createdBy = applySelect(owner, include.createdBy.select);
          }
          if (include?.members) {
            out.members = state.projectMembers
              .filter((m) => m.projectId === p.id && matchesWhere(m, include.members.where))
              .map((m) => applySelect(m, include.members.select));
          }
          if (include?._count?.select) {
            out._count = {};
            if (include._count.select.files) {
              out._count.files = state.workspaceFiles.filter((f) => f.projectId === p.id).length;
            }
            if (include._count.select.members) {
              out._count.members = state.projectMembers.filter((m) => m.projectId === p.id).length;
            }
          }
          return out;
        });
      },

      async findUnique({ where, include }) {
        const p = state.projects.find((item) => matchesWhere(item, where));
        if (!p) return null;
        const out = clone(p);
        if (include?.createdBy) {
          const owner = state.users.find((u) => u.id === p.createdById);
          out.createdBy = applySelect(owner, include.createdBy.select);
        }
        if (include?.files) {
          out.files = state.workspaceFiles
            .filter((f) => f.projectId === p.id)
            .map((f) => applySelect(f, include.files.select));
        }
        if (include?.members) {
          out.members = state.projectMembers
            .filter((m) => m.projectId === p.id)
            .map((m) => {
              const user = state.users.find((u) => u.id === m.userId);
              return {
                role: m.role,
                joinedAt: m.joinedAt,
                user: applySelect(user, include.members.select.user.select),
              };
            });
        }
        return out;
      },

      async create({ data }) {
        const project = {
          id: data.id || crypto.randomUUID(),
          name: data.name,
          templateType: data.templateType || 'BLANK',
          createdById: data.createdById,
          createdAt: new Date(),
        };
        state.projects.push(project);
        return clone(project);
      },

      async delete({ where }) {
        const idx = state.projects.findIndex((p) => matchesWhere(p, where));
        if (idx === -1) throw new Error('Project not found');
        const [removed] = state.projects.splice(idx, 1);
        state.projectMembers = state.projectMembers.filter((m) => m.projectId !== removed.id);
        state.projectInvites = state.projectInvites.filter((i) => i.projectId !== removed.id);
        state.workspaceFiles = state.workspaceFiles.filter((f) => f.projectId !== removed.id);
        return clone(removed);
      },
    },

    projectMember: {
      async findUnique({ where }) {
        if (where?.projectId_userId) {
          const found = state.projectMembers.find(
            (m) =>
              m.projectId === where.projectId_userId.projectId &&
              m.userId === where.projectId_userId.userId
          );
          return found ? clone(found) : null;
        }
        const found = state.projectMembers.find((m) => matchesWhere(m, where));
        return found ? clone(found) : null;
      },

      async create({ data }) {
        const member = {
          id: data.id || crypto.randomUUID(),
          projectId: data.projectId,
          userId: data.userId,
          role: data.role || 'EDITOR',
          joinedAt: new Date(),
        };
        state.projectMembers.push(member);
        return clone(member);
      },

      async deleteMany({ where }) {
        const before = state.projectMembers.length;
        state.projectMembers = state.projectMembers.filter((m) => !matchesWhere(m, where));
        return { count: before - state.projectMembers.length };
      },
    },

    projectInvite: {
      async findMany({ where, select }) {
        return state.projectInvites
          .filter((i) => matchesWhere(i, where))
          .sort((a, b) => b.createdAt - a.createdAt)
          .map((i) => applySelect(i, select));
      },

      async findUnique({ where, include }) {
        const inv = state.projectInvites.find((i) => matchesWhere(i, where));
        if (!inv) return null;
        const out = clone(inv);
        if (include?.project) {
          const p = state.projects.find((item) => item.id === inv.projectId);
          out.project = applySelect(p, include.project.select);
        }
        if (include?.createdBy) {
          const u = state.users.find((item) => item.id === inv.createdById);
          out.createdBy = applySelect(u, include.createdBy.select);
        }
        return out;
      },

      async create({ data, select }) {
        const inv = {
          id: data.id || crypto.randomUUID(),
          token: data.token,
          projectId: data.projectId,
          role: data.role || 'EDITOR',
          createdById: data.createdById,
          expiresAt: data.expiresAt ?? null,
          maxUses: data.maxUses ?? null,
          usedCount: data.usedCount ?? 0,
          createdAt: new Date(),
        };
        state.projectInvites.push(inv);
        return applySelect(inv, select);
      },

      async update({ where, data }) {
        const inv = state.projectInvites.find((i) => matchesWhere(i, where));
        if (!inv) throw new Error('Invite not found');
        if (data.usedCount?.increment) {
          inv.usedCount += data.usedCount.increment;
        }
        return clone(inv);
      },

      async updateMany({ where, data }) {
        let count = 0;
        for (const inv of state.projectInvites) {
          if (matchesWhere(inv, where)) {
            if (data.usedCount?.increment) {
              inv.usedCount += data.usedCount.increment;
            }
            count++;
          }
        }
        return { count };
      },
    },

    workspaceFile: {
      async findUnique({ where }) {
        let found = null;
        if (where?.projectId_path) {
          found = state.workspaceFiles.find(
            (f) =>
              f.projectId === where.projectId_path.projectId &&
              f.path === where.projectId_path.path
          );
        } else {
          found = state.workspaceFiles.find((f) => matchesWhere(f, where));
        }
        return found ? clone(found) : null;
      },

      async findFirst({ where }) {
        const found = state.workspaceFiles.find((f) => matchesWhere(f, where));
        return found ? clone(found) : null;
      },

      async findMany({ where } = {}) {
        return state.workspaceFiles
          .filter((f) => matchesWhere(f, where))
          .map((f) => clone(f));
      },

      async create({ data }) {
        const existing = state.workspaceFiles.find(
          (f) => f.projectId === data.projectId && f.path === data.path
        );
        if (existing) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
        const file = {
          id: data.id || crypto.randomUUID(),
          projectId: data.projectId,
          name: data.name,
          path: data.path,
          content: data.content ?? '',
          crdtState: data.crdtState ? Buffer.from(data.crdtState) : null,
          updatedAt: new Date(),
        };
        state.workspaceFiles.push(file);
        return clone(file);
      },

      async update({ where, data }) {
        let file = null;
        if (where?.projectId_path) {
          file = state.workspaceFiles.find(
            (f) =>
              f.projectId === where.projectId_path.projectId &&
              f.path === where.projectId_path.path
          );
        } else {
          file = state.workspaceFiles.find((f) => matchesWhere(f, where));
        }
        if (!file) {
          throw new Error('WorkspaceFile not found');
        }
        if (data.name !== undefined) file.name = data.name;
        if (data.path !== undefined) file.path = data.path;
        if (data.content !== undefined) file.content = data.content;
        if (data.crdtState !== undefined) {
          file.crdtState = data.crdtState ? Buffer.from(data.crdtState) : null;
        }
        file.updatedAt = new Date();
        return clone(file);
      },

      async upsert({ where, update, create }) {
        const existing = await this.findUnique({ where });
        if (existing) {
          return this.update({ where, data: update });
        }
        return this.create({ data: create });
      },

      async delete({ where }) {
        let idx = -1;
        if (where?.projectId_path) {
          idx = state.workspaceFiles.findIndex(
            (f) =>
              f.projectId === where.projectId_path.projectId &&
              f.path === where.projectId_path.path
          );
        } else {
          idx = state.workspaceFiles.findIndex((f) => matchesWhere(f, where));
        }
        if (idx === -1) {
          throw new Error('WorkspaceFile not found');
        }
        const [removed] = state.workspaceFiles.splice(idx, 1);
        return clone(removed);
      },
    },

    async $transaction(fn) {
      return fn(client);
    },
  };

  return client;
}
