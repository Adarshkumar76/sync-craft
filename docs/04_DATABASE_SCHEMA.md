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
  id          String          @id @default(uuid()) @db.Uuid
  email       String          @unique
  username    String          @unique
  projects    Project[]       @relation("CreatedProjects")
  memberships ProjectMember[]
  createdAt   DateTime        @default(now()) @map("created_at")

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

Stores the raw binary Yjs state produced from the live document. The supplied design uses this to preserve logical clocks, client IDs, and deletion tombstones across restarts.

## 3. Debounced Snapshot Strategy

- Do not write to PostgreSQL for every keystroke.
- Queue dirty file IDs in the Node.js process.
- Flush snapshots every 15 to 30 seconds according to the supplied specification.
- Perform an immediate final flush when a room reaches zero active connections.
