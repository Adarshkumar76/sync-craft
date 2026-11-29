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
  defaultOpen,
}: {
  node: TreeFolder;
  depth: number;
  activeFilePath: string;
  onSelectFile: (path: string) => void;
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
                defaultOpen
              />
            ) : (
              <FileNode
                key={child.path}
                node={child}
                depth={depth + 1}
                isActive={child.path === activeFilePath}
                onSelectFile={onSelectFile}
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
}: {
  node: TreeFile;
  depth: number;
  isActive: boolean;
  onSelectFile: (path: string) => void;
}) {
  return (
    <button
      type="button"
      title={node.path}
      onClick={() => onSelectFile(node.path)}
      className={`flex items-center w-full gap-1.5 py-[3px] pr-2 text-left transition-colors ${
        isActive
          ? 'bg-[#1E1E1E] text-[#FFFFFF]'
          : 'text-[#999999] hover:bg-[#111111] hover:text-[#CCCCCC]'
      }`}
      style={{ paddingLeft: `${8 + depth * 12}px` }}
    >
      <span className="shrink-0">{getFileIcon(node.name)}</span>
      <span
        className={`text-[11px] font-mono truncate ${isActive ? 'text-[#FFFFFF] font-medium' : ''}`}
      >
        {node.name}
      </span>
      {isActive && <span className="ml-auto w-0.5 h-3 bg-[#FFFFFF] rounded-full shrink-0" />}
    </button>
  );
}

// ── Main FileTree component ───────────────────────────────────────────────────
export interface FileTreeProps {
  projectName: string;
  files: ProjectFileRecord[];
  activeFilePath: string;
  onSelectFile: (path: string) => void;
}

export function FileTree({ projectName, files, activeFilePath, onSelectFile }: FileTreeProps) {
  const tree = useMemo(() => buildTree(files), [files]);

  return (
    <div className="flex flex-col h-full bg-[#080808] border-r border-[#1E1E1E] select-none overflow-hidden">
      {/* Explorer header */}
      <div className="flex items-center px-3 h-8 border-b border-[#1E1E1E] shrink-0">
        <span className="text-[10px] font-mono font-semibold text-[#555555] uppercase tracking-widest">
          Explorer
        </span>
      </div>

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
                defaultOpen
              />
            ) : (
              <FileNode
                key={node.path}
                node={node}
                depth={0}
                isActive={node.path === activeFilePath}
                onSelectFile={onSelectFile}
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
