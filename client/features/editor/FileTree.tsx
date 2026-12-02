'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  FileCode2,
  FileText,
  FileJson,
  FileType,
  FilePlus2,
  Pencil,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import type { ProjectFileRecord } from '@/features/projects';

// ── File icon helper ──────────────────────────────────────────────────────────
function getFileIcon(name: string): React.ReactNode {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  const cls = 'w-3.5 h-3.5 shrink-0';
  if (['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs'].includes(ext))
    return <FileCode2 className={`${cls} text-[#888888]`} />;
  if (['json', 'jsonc'].includes(ext))
    return <FileJson className={`${cls} text-[#888888]`} />;
  if (['md', 'mdx', 'txt'].includes(ext))
    return <FileText className={`${cls} text-[#888888]`} />;
  if (['py', 'rb', 'go', 'rs', 'java', 'cpp', 'c', 'cs', 'php', 'sh', 'bash'].includes(ext))
    return <FileCode2 className={`${cls} text-[#888888]`} />;
  if (['css', 'scss', 'sass', 'less'].includes(ext))
    return <FileType className={`${cls} text-[#888888]`} />;
  return <File className={`${cls} text-[#666666]`} />;
}

// ── Tree node types ────────────────────────────────────────────────────────────
type TreeFile = {
  kind: 'file';
  name: string;
  path: string;
};

type TreeFolder = {
  kind: 'folder';
  name: string;
  path: string;
  children: TreeNode[];
};

type TreeNode = TreeFile | TreeFolder;

// ── Build tree from flat file list ────────────────────────────────────────────
function buildTree(files: ProjectFileRecord[]): TreeNode[] {
  const root: TreeFolder = { kind: 'folder', name: '', path: '', children: [] };

  for (const file of files) {
    const parts = file.path.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');

      if (isLast) {
        current.children.push({ kind: 'file', name: part, path: file.path });
      } else {
        let folder = current.children.find(
          (n): n is TreeFolder => n.kind === 'folder' && n.name === part
        );
        if (!folder) {
          folder = { kind: 'folder', name: part, path: currentPath, children: [] };
          current.children.push(folder);
        }
        current = folder;
      }
    }
  }

  // Sort: folders first, then files, both alphabetical
  function sortNodes(nodes: TreeNode[]): TreeNode[] {
    return nodes
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((n) => (n.kind === 'folder' ? { ...n, children: sortNodes(n.children) } : n));
  }

  return sortNodes(root.children);
}

// ── Folder node component ─────────────────────────────────────────────────────
function FolderNode({
  node,
  depth,
  activeFilePath,
  onSelectFile,
  onRenameFile,
  onDeleteFile,
  readOnly,
  defaultOpen,
}: {
  node: TreeFolder;
  depth: number;
  activeFilePath: string;
  onSelectFile: (path: string) => void;
  onRenameFile?: (oldPath: string, newPath: string) => Promise<void> | void;
  onDeleteFile?: (path: string) => Promise<void> | void;
  readOnly?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? true);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center w-full gap-1 py-[3px] pr-2 text-left hover:bg-[#141414] transition-colors group"
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        <span className="text-[#555555] group-hover:text-[#888888] transition-colors">
          {open ? (
            <ChevronDown className="w-3 h-3 shrink-0" />
          ) : (
            <ChevronRight className="w-3 h-3 shrink-0" />
          )}
        </span>
        {open ? (
          <FolderOpen className="w-3.5 h-3.5 shrink-0 text-[#888888]" />
        ) : (
          <Folder className="w-3.5 h-3.5 shrink-0 text-[#666666]" />
        )}
        <span className="ml-1 text-[11px] font-mono text-[#AAAAAA] tracking-wide truncate">
          {node.name}
        </span>
      </button>

      {open && (
        <div>
          {node.children.map((child) =>
            child.kind === 'folder' ? (
              <FolderNode
                key={child.path}
                node={child}
                depth={depth + 1}
                activeFilePath={activeFilePath}
                onSelectFile={onSelectFile}
                onRenameFile={onRenameFile}
                onDeleteFile={onDeleteFile}
                readOnly={readOnly}
                defaultOpen
              />
            ) : (
              <FileNode
                key={child.path}
                node={child}
                depth={depth + 1}
                isActive={child.path === activeFilePath}
                onSelectFile={onSelectFile}
                onRenameFile={onRenameFile}
                onDeleteFile={onDeleteFile}
                readOnly={readOnly}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

// ── File node component ───────────────────────────────────────────────────────
function FileNode({
  node,
  depth,
  isActive,
  onSelectFile,
  onRenameFile,
  onDeleteFile,
  readOnly,
}: {
  node: TreeFile;
  depth: number;
  isActive: boolean;
  onSelectFile: (path: string) => void;
  onRenameFile?: (oldPath: string, newPath: string) => Promise<void> | void;
  onDeleteFile?: (path: string) => Promise<void> | void;
  readOnly?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draftPath, setDraftPath] = useState(node.path);

  const commitRename = async () => {
    const trimmed = draftPath.trim();
    setEditing(false);
    if (!trimmed || trimmed === node.path || !onRenameFile) {
      setDraftPath(node.path);
      return;
    }
    try {
      await onRenameFile(node.path, trimmed);
    } catch {
      setDraftPath(node.path);
    }
  };

  if (editing) {
    return (
      <div
        className="flex items-center gap-1 py-[2px] pr-2 bg-[#141414]"
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        <input
          type="text"
          value={draftPath}
          onChange={(e) => setDraftPath(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void commitRename();
            if (e.key === 'Escape') {
              setDraftPath(node.path);
              setEditing(false);
            }
          }}
          autoFocus
          className="flex-1 min-w-0 bg-[#000000] border border-[#333333] text-[#FFFFFF] text-[11px] font-mono px-1.5 py-0.5 rounded-sm focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void commitRename()}
          title="Confirm rename"
          className="text-[#A3A3A3] hover:text-[#FFFFFF] p-0.5"
        >
          <Check className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => {
            setDraftPath(node.path);
            setEditing(false);
          }}
          title="Cancel"
          className="text-[#737373] hover:text-[#FFFFFF] p-0.5"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`group flex items-center w-full gap-1.5 py-[3px] pr-2 transition-colors ${
        isActive
          ? 'bg-[#1E1E1E] text-[#FFFFFF]'
          : 'text-[#999999] hover:bg-[#111111] hover:text-[#CCCCCC]'
      }`}
      style={{ paddingLeft: `${8 + depth * 12}px` }}
    >
      <button
        type="button"
        title={node.path}
        onClick={() => onSelectFile(node.path)}
        className="flex items-center flex-1 min-w-0 gap-1.5 text-left"
      >
        <span className="shrink-0">{getFileIcon(node.name)}</span>
        <span
          className={`text-[11px] font-mono truncate ${isActive ? 'text-[#FFFFFF] font-medium' : ''}`}
        >
          {node.name}
        </span>
      </button>

      {!readOnly && (onRenameFile || onDeleteFile) && (
        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
          {onRenameFile && (
            <button
              type="button"
              title={`Rename ${node.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setDraftPath(node.path);
                setEditing(true);
              }}
              className="p-0.5 text-[#737373] hover:text-[#FFFFFF]"
            >
              <Pencil className="w-3 h-3" />
            </button>
          )}
          {onDeleteFile && (
            <button
              type="button"
              title={`Delete ${node.name}`}
              onClick={(e) => {
                e.stopPropagation();
                void onDeleteFile(node.path);
              }}
              className="p-0.5 text-[#737373] hover:text-[#EF4444]"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {isActive && (
        <span className="w-0.5 h-3 bg-[#FFFFFF] rounded-full shrink-0 group-hover:hidden" />
      )}
    </div>
  );
}

// ── Main FileTree component ───────────────────────────────────────────────────
export interface FileTreeProps {
  projectName: string;
  files: ProjectFileRecord[];
  activeFilePath: string;
  onSelectFile: (path: string) => void;
  onCreateFile?: (path: string) => Promise<void> | void;
  onRenameFile?: (oldPath: string, newPath: string) => Promise<void> | void;
  onDeleteFile?: (path: string) => Promise<void> | void;
  readOnly?: boolean;
}

export function FileTree({
  projectName,
  files,
  activeFilePath,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDeleteFile,
  readOnly = false,
}: FileTreeProps) {
  const tree = useMemo(() => buildTree(files), [files]);
  const [creating, setCreating] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    const trimmed = newFilePath.trim();
    if (!trimmed) {
      setCreating(false);
      return;
    }
    if (!onCreateFile) return;

    setErrorMsg(null);
    try {
      await onCreateFile(trimmed);
      setNewFilePath('');
      setCreating(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create file');
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border-r border-[#1E1E1E] select-none overflow-hidden">
      {/* Explorer header */}
      <div className="flex items-center justify-between px-3 h-8 border-b border-[#1E1E1E] shrink-0">
        <span className="text-[10px] font-mono font-semibold text-[#555555] uppercase tracking-widest">
          Explorer
        </span>
        {!readOnly && onCreateFile && (
          <button
            type="button"
            title="New File"
            onClick={() => {
              setCreating((v) => !v);
              setErrorMsg(null);
            }}
            className="text-[#737373] hover:text-[#FFFFFF] p-0.5 rounded-sm transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Inline New File Input */}
      {creating && (
        <div className="px-2 py-1.5 border-b border-[#1E1E1E] bg-[#0D0D0D] space-y-1 shrink-0">
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={newFilePath}
              onChange={(e) => setNewFilePath(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate();
                if (e.key === 'Escape') {
                  setCreating(false);
                  setNewFilePath('');
                  setErrorMsg(null);
                }
              }}
              placeholder="src/helper.py"
              autoFocus
              className="flex-1 min-w-0 bg-[#000000] border border-[#333333] text-[#FFFFFF] text-[11px] font-mono px-1.5 py-1 rounded-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCreate()}
              title="Create"
              className="p-1 text-[#A3A3A3] hover:text-[#FFFFFF]"
            >
              <Check className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setNewFilePath('');
                setErrorMsg(null);
              }}
              title="Cancel"
              className="p-1 text-[#737373] hover:text-[#FFFFFF]"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {errorMsg && <p className="text-[10px] font-mono text-[#EF4444] truncate">{errorMsg}</p>}
        </div>
      )}

      {/* Project root label */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-[#141414] shrink-0">
        <ChevronDown className="w-3 h-3 text-[#555555] shrink-0" />
        <span className="text-[11px] font-mono font-semibold text-[#CCCCCC] uppercase tracking-wide truncate">
          {projectName}
        </span>
      </div>

      {/* File tree scroll area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-1 min-h-0">
        {tree.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <p className="text-[10px] font-mono text-[#444444]">No files in this workspace.</p>
          </div>
        ) : (
          tree.map((node) =>
            node.kind === 'folder' ? (
              <FolderNode
                key={node.path}
                node={node}
                depth={0}
                activeFilePath={activeFilePath}
                onSelectFile={onSelectFile}
                onRenameFile={onRenameFile}
                onDeleteFile={onDeleteFile}
                readOnly={readOnly}
                defaultOpen
              />
            ) : (
              <FileNode
                key={node.path}
                node={node}
                depth={0}
                isActive={node.path === activeFilePath}
                onSelectFile={onSelectFile}
                onRenameFile={onRenameFile}
                onDeleteFile={onDeleteFile}
                readOnly={readOnly}
              />
            )
          )
        )}
      </div>

      {/* Footer: file count */}
      <div className="shrink-0 border-t border-[#141414] px-3 py-1.5">
        <span className="text-[10px] font-mono text-[#444444]">
          {files.length} {files.length === 1 ? 'file' : 'files'}
        </span>
      </div>
    </div>
  );
}

export default FileTree;
