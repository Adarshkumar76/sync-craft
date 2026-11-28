/**
 * Monaco Model Manager and View State Cache.
 * Implements Task 2.7 / Gotcha 11:
 * - Stable file:/// URI models
 * - Preserves cursor, scroll position, and view state across tab switches
 * - Prevents editor model leaks and memory churn
 */

export interface ModelEntry {
  path: string;
  uri: any; // monaco.Uri
  model: any; // monaco.editor.ITextModel
  viewState?: any; // monaco.editor.ICodeEditorViewState | null
  language: string;
}

class ModelManager {
  private models = new Map<string, ModelEntry>();

  /**
   * Determine Monaco language ID from file extension.
   */
  getLanguageForPath(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts':
        return 'typescript';
      case 'tsx':
        return 'typescript';
      case 'js':
      case 'jsx':
      case 'mjs':
        return 'javascript';
      case 'py':
        return 'python';
      case 'cpp':
      case 'cc':
      case 'cxx':
      case 'h':
      case 'hpp':
        return 'cpp';
      case 'c':
        return 'c';
      case 'json':
        return 'json';
      case 'html':
        return 'html';
      case 'css':
        return 'css';
      case 'md':
      case 'markdown':
        return 'markdown';
      case 'yaml':
      case 'yml':
        return 'yaml';
      case 'sql':
        return 'sql';
      case 'sh':
      case 'bash':
        return 'shell';
      default:
        return 'plaintext';
    }
  }

  /**
   * Normalize path to a clean forward-slash relative path without leading slashes.
   */
  normalizePath(filePath: string): string {
    return filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  /**
   * Get an existing cached model or create a new stable URI model.
   */
  getOrCreateModel(monaco: any, filePath: string, initialContent: string = ''): ModelEntry {
    const cleanPath = this.normalizePath(filePath);
    let entry = this.models.get(cleanPath);

    if (entry && !entry.model.isDisposed()) {
      return entry;
    }

    const uri = monaco.Uri.parse(`file:///${cleanPath}`);
    let model = monaco.editor.getModel(uri);

    const language = this.getLanguageForPath(cleanPath);

    if (!model) {
      model = monaco.editor.createModel(initialContent, language, uri);
    }

    entry = {
      path: cleanPath,
      uri,
      model,
      language,
      viewState: null
    };

    this.models.set(cleanPath, entry);
    return entry;
  }

  /**
   * Save view-state (cursor coordinates, selection, scroll position) for current active file.
   */
  saveViewState(filePath: string, editor: any) {
    const cleanPath = this.normalizePath(filePath);
    const entry = this.models.get(cleanPath);
    if (entry && editor) {
      entry.viewState = editor.saveViewState();
    }
  }

  /**
   * Switch the editor to target file, preserving and restoring view state.
   */
  switchActiveModel(monaco: any, editor: any, targetPath: string, initialContent: string = ''): ModelEntry {
    const cleanPath = this.normalizePath(targetPath);
    const entry = this.getOrCreateModel(monaco, cleanPath, initialContent);

    if (editor) {
      editor.setModel(entry.model);
      if (entry.viewState) {
        editor.restoreViewState(entry.viewState);
      }
      editor.focus();
    }

    return entry;
  }

  /**
   * Dispose and unregister a model when permanently deleted.
   */
  deleteModel(filePath: string) {
    const cleanPath = this.normalizePath(filePath);
    const entry = this.models.get(cleanPath);
    if (entry) {
      if (!entry.model.isDisposed()) {
        entry.model.dispose();
      }
      this.models.delete(cleanPath);
    }
  }

  /**
   * Dispose all models on workspace close.
   */
  disposeAll() {
    for (const [, entry] of this.models) {
      if (!entry.model.isDisposed()) {
        entry.model.dispose();
      }
    }
    this.models.clear();
  }
}

export const modelManager = new ModelManager();
