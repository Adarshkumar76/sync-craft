import { loader } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

/**
 * Configure Monaco Editor to load exclusively from local worker assets in /public/monaco-editor/min/vs.
 * Satisfies the Zero-CDN Offline Invariant (Gotcha 6 / Task 2.2).
 */
export function configureLocalMonaco() {
  if (typeof window !== 'undefined') {
    loader.config({
      paths: {
        vs: '/monaco-editor/min/vs'
      }
    });
  }
}

/**
 * Register strict high-contrast monochrome themes adhering to UI design system (docs/10_UI_UX_DESIGN_SYSTEM.md).
 * No purple, indigo, or glowing neon gradients.
 */
export function registerMonochromeThemes(monaco: any) {
  monaco.editor.defineTheme('sync-craft-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'EDEDED', background: '000000' },
      { token: 'comment', foreground: '555555', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'FFFFFF', fontStyle: 'bold' },
      { token: 'string', foreground: 'CCCCCC' },
      { token: 'number', foreground: 'E0E0E0' },
      { token: 'type', foreground: 'FFFFFF', fontStyle: 'bold' },
      { token: 'identifier', foreground: 'EDEDED' },
      { token: 'delimiter', foreground: '888888' }
    ],
    colors: {
      'editor.background': '#000000',
      'editor.foreground': '#EDEDED',
      'editor.lineHighlightBackground': '#0C0C0C',
      'editorLineNumber.foreground': '#404040',
      'editorLineNumber.activeForeground': '#CCCCCC',
      'editorCursor.foreground': '#FFFFFF',
      'editorWhitespace.foreground': '#222222',
      'editorIndentGuide.background': '#171717',
      'editorIndentGuide.activeBackground': '#333333',
      'editor.selectionBackground': '#262626',
      'editor.inactiveSelectionBackground': '#181818'
    }
  });

  monaco.editor.defineTheme('sync-craft-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: '111827', background: 'FFFFFF' },
      { token: 'comment', foreground: '6B7280', fontStyle: 'italic' },
      { token: 'keyword', foreground: '000000', fontStyle: 'bold' },
      { token: 'string', foreground: '374151' },
      { token: 'number', foreground: '1F2937' },
      { token: 'type', foreground: '000000', fontStyle: 'bold' }
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#111827',
      'editor.lineHighlightBackground': '#F9FAFB',
      'editorLineNumber.foreground': '#9CA3AF',
      'editorLineNumber.activeForeground': '#111827',
      'editorCursor.foreground': '#000000',
      'editor.selectionBackground': '#E5E7EB',
      'editor.inactiveSelectionBackground': '#F3F4F6'
    }
  });
}

/**
 * Standard developer editor settings (IBM Plex Mono typography, clean geometry).
 */
export const defaultEditorOptions: editor.IStandaloneEditorConstructionOptions = {
  fontFamily: "'IBM Plex Mono', 'JetBrains Mono', Consolas, monospace",
  fontSize: 13,
  lineHeight: 20,
  tabSize: 2,
  minimap: { enabled: true, maxColumn: 80, scale: 1 },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  cursorBlinking: 'smooth',
  cursorSmoothCaretAnimation: 'on',
  renderLineHighlight: 'all',
  fixedOverflowWidgets: true,
  wordWrap: 'on'
};
