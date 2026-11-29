'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Folder, Share2, Trash2, Users } from 'lucide-react';
import { ProjectSummary } from '@/features/projects';

interface ProjectListSectionProps {
  title: string;
  subtitle: string;
  emptyMessage: string;
  projects: ProjectSummary[];
  allowManage: boolean;
  onShare?: (project: ProjectSummary) => void;
  onDelete?: (project: ProjectSummary) => void;
}

export function ProjectListSection({
  title,
  subtitle,
  emptyMessage,
  projects,
  allowManage,
  onShare,
  onDelete,
}: ProjectListSectionProps) {
  return (
    <section className="bg-[#0A0A0A] border border-[#262626] rounded-sm">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#262626] bg-[#121212]">
        <div>
          <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#FFFFFF]">
            {title}
          </h2>
          <p className="text-[11px] font-mono text-[#737373] mt-0.5">{subtitle}</p>
        </div>
        <span className="text-xs font-mono text-[#A3A3A3] px-2 py-0.5 border border-[#262626] bg-[#000000] rounded-sm">
          {projects.length}
        </span>
      </div>

      {projects.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs font-mono text-[#525252]">
          {emptyMessage}
        </div>
      ) : (
        <div className="divide-y divide-[#1E1E1E]">
          {projects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#121212]/70 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-[#A3A3A3] shrink-0" />
                  <Link
                    href={`/workspace/${project.id}`}
                    className="text-sm font-semibold text-[#FFFFFF] hover:underline truncate"
                  >
                    {project.name}
                  </Link>
                  <span className="px-1.5 py-0.5 text-[10px] font-mono border border-[#333333] bg-[#000000] text-[#CCCCCC] rounded-sm">
                    {project.role}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#737373] mt-1">
                  <span>{project.templateType}</span>
                  <span>&bull;</span>
                  <span>{project.fileCount} files</span>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {project.memberCount}
                  </span>
                  {!allowManage && (
                    <>
                      <span>&bull;</span>
                      <span>Owner: {project.createdBy.username}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {allowManage && onShare && (
                  <button
                    type="button"
                    onClick={() => onShare(project)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#121212] hover:bg-[#1E1E1E] border border-[#262626] text-xs font-mono text-[#EDEDED] rounded-sm"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Invite</span>
                  </button>
                )}

                {allowManage && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(project)}
                    className="p-1.5 bg-[#121212] hover:bg-[#1E1E1E] border border-[#262626] text-[#737373] hover:text-[#FFFFFF] rounded-sm"
                    title="Delete project"
                    aria-label={`Delete ${project.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <Link
                  href={`/workspace/${project.id}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#E5E5E5] text-[#000000] text-xs font-semibold rounded-sm"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
