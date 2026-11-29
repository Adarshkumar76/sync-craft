'use client';

import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { createProject, TemplateType } from '@/features/projects';
import { ApiError } from '@/features/auth';

const TEMPLATES: Array<{ id: TemplateType; label: string; desc: string }> = [
  { id: 'PYTHON_PROJECT', label: 'Python Project', desc: 'main.py + utils.py multi-file workspace' },
  { id: 'NODE_FULLSTACK', label: 'Node.js App', desc: 'index.js HTTP server + package.json' },
  { id: 'SINGLE_SCRIPT', label: 'Single Script', desc: 'Minimal JavaScript scratchpad' },
  { id: 'BLANK', label: 'Blank Workspace', desc: 'Clean workspace with README.md' },
];

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (projectId: string) => void;
}

export function CreateProjectModal({ isOpen, onClose, onCreated }: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [templateType, setTemplateType] = useState<TemplateType>('PYTHON_PROJECT');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await createProject({ name, templateType });
      setName('');
      onCreated(res.project.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create workspace');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#000000]/80 flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-[#0A0A0A] border border-[#262626] rounded-sm p-5">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3 mb-4">
          <h2 className="text-sm font-semibold text-[#FFFFFF] uppercase tracking-wider font-mono">
            New Collaborative Workspace
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#737373] hover:text-[#FFFFFF] p-1"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="project-name" className="block text-xs font-mono text-[#A3A3A3] mb-1.5">
              WORKSPACE NAME
            </label>
            <input
              id="project-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="distributed-crdt-lab"
              className="w-full px-3 py-2 bg-[#000000] border border-[#262626] focus:border-[#525252] focus:outline-none text-sm font-mono text-[#EDEDED] rounded-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-mono text-[#A3A3A3] mb-2">TEMPLATE</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TEMPLATES.map((tpl) => {
                const selected = templateType === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateType(tpl.id)}
                    className={`text-left p-3 border rounded-sm transition-colors ${
                      selected
                        ? 'bg-[#181818] border-[#FFFFFF] text-[#FFFFFF]'
                        : 'bg-[#000000] border-[#262626] text-[#A3A3A3] hover:border-[#404040]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{tpl.label}</div>
                    <div className="text-[11px] font-mono text-[#737373] mt-1">{tpl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="px-3 py-2 bg-[#121212] border border-[#525252] text-xs font-mono text-[#EDEDED] rounded-sm">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#262626]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] border border-[#262626] rounded-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#FFFFFF] hover:bg-[#E5E5E5] disabled:opacity-50 text-[#000000] text-xs font-semibold rounded-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitting ? 'Creating...' : 'Create Workspace'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
