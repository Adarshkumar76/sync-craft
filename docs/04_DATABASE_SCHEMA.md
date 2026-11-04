# Database Schema & Two-Tier Persistence - Sync-Craft

## 1. Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  OWNER
  EDITOR
  VIEWER
}

enum TemplateType {
  BLANK
  SINGLE_SCRIPT
  NODE_FULLSTACK
  PYTHON_PROJECT
}

model User {
  id              String          @id @default(uuid()) @db.Uuid
  email           String          @unique
  username        String          @unique
  projects        Project[]       @relation("CreatedProjects")
  memberships     ProjectMember[]
  invitesCreated  ProjectInvite[] @relation("CreatedInvites")
  createdAt       DateTime        @default(now()) @map("created_at")

  @@map("users")
}

model Project {
  id           String          @id @default(uuid()) @db.Uuid
  name         String          @db.VarChar(255)
  templateType TemplateType    @default(BLANK) @map("template_type")
  createdById  String          @db.Uuid @map("created_by")
  createdBy    User            @relation("CreatedProjects", fields: [createdById], references: [id], onDelete: Cascade)
  members      ProjectMember[]
  files        WorkspaceFile[]
  invites      ProjectInvite[]
  createdAt    DateTime        @default(now()) @map("created_at")

  @@map("projects")
}

model ProjectMember {
  id        String   @id @default(uuid()) @db.Uuid
  projectId String   @db.Uuid @map("project_id")
  userId    String   @db.Uuid @map("user_id")
  role      Role     @default(EDITOR)
  joinedAt  DateTime @default(now()) @map("joined_at")

  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([projectId, userId])
  @@map("project_members")
}

model ProjectInvite {
  id          String    @id @default(uuid()) @db.Uuid
  token       String    @unique @db.VarChar(128)
  projectId   String    @db.Uuid @map("project_id")
  role        Role      @default(EDITOR)
  createdById String    @db.Uuid @map("created_by")
  expiresAt   DateTime? @map("expires_at")
  maxUses     Int?      @map("max_uses")
  usedCount   Int       @default(0) @map("used_count")
  createdAt   DateTime  @default(now()) @map("created_at")

  project     Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  createdBy   User      @relation("CreatedInvites", fields: [createdById], references: [id], onDelete: Cascade)

  @@map("project_invites")
}

model WorkspaceFile {
  id        String   @id @default(uuid()) @db.Uuid
  projectId String   @db.Uuid @map("project_id")
  name      String   @db.VarChar(255)
  path      String   @db.VarChar(512)
  content   String   @default("") @db.Text
  crdtState Bytes?   @map("crdt_state")
  updatedAt DateTime @default(now()) @updatedAt @map("updated_at")

  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@unique([projectId, path])
  @@map("workspace_files")
}
```

## 2. Two-Tier Storage

### `content TEXT`

Stores the plain-text representation for fast previews, code search, downloads, and execution payloads.

### `crdt_state BYTEA`

Stores the raw binary Yjs state produced from the live document. The design uses this to preserve logical clocks, client IDs, and deletion tombstones across restarts.

## 3. Debounced Snapshot Strategy

- Do not write to PostgreSQL for every keystroke.
- Queue dirty file IDs in the Node.js process.
- Flush snapshots every 15 to 30 seconds according to the supplied specification.
- Perform an immediate final flush when a room reaches zero active connections.

## 4. Invitation Lifecycle & Security

- `ProjectInvite` stores cryptographically random URL-safe tokens (e.g. `nanoid(24)` or `crypto.randomBytes(16).toString('hex')`).
- On access via `/invite/[token]`:
  1. Verify token exists, is not expired (`expiresAt > now()`), and has remaining claims (`usedCount < maxUses`).
  2. If the user is authenticated, create or upsert a `ProjectMember` record with the configured `Role`.
  3. Increment `usedCount`.
  4. Redirect authenticated user to `/workspace/[id]`.
