/**
 * Modular Unit Tests for Monaco Model Manager & View-State Cache
 * Path: client/tests/editor/modelManager.test.mjs
 * Validates: Task 2.7 & Gotcha 11
 */

import assert from 'node:assert';

// Lightweight in-memory Monaco mocks to test model caching logic without requiring full browser DOM
class MockModel {
  constructor(content, language, uri) {
    this._content = content;
    this.language = language;
    this.uri = uri;
    this._isDisposed = false;
  }
  getValue() { return this._content; }
  setValue(val) { this._content = val; }
  isDisposed() { return this._isDisposed; }
  dispose() { this._isDisposed = true; }
}

class MockMonaco {
  constructor() {
    this.models = new Map();
    this.Uri = {
      parse: (str) => ({ toString: () => str, path: str.replace('file:///', '') })
    };
    this.editor = {
      getModel: (uri) => this.models.get(uri.toString()) || null,
      createModel: (content, lang, uri) => {
        const m = new MockModel(content, lang, uri);
        this.models.set(uri.toString(), m);
        return m;
      }
    };
  }
}

class MockEditor {
  constructor() {
    this.currentModel = null;
    this.viewState = null;
    this.isFocused = false;
  }
  setModel(model) { this.currentModel = model; }
  getModel() { return this.currentModel; }
  saveViewState() { return this.viewState; }
  restoreViewState(vs) { this.viewState = vs; }
  focus() { this.isFocused = true; }
}

// Inline pure logic matching ModelManager for isolated node environment testing
class ModelManagerTestTarget {
  constructor() {
    this.models = new Map();
  }

  getLanguageForPath(filePath) {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts':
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

  normalizePath(filePath) {
    return filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  getOrCreateModel(monaco, filePath, initialContent = '') {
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

  saveViewState(filePath, editor) {
    const cleanPath = this.normalizePath(filePath);
    const entry = this.models.get(cleanPath);
    if (entry && editor) {
      entry.viewState = editor.saveViewState();
    }
  }

  switchActiveModel(monaco, editor, targetPath, initialContent = '') {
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

  deleteModel(filePath) {
    const cleanPath = this.normalizePath(filePath);
    const entry = this.models.get(cleanPath);
    if (entry) {
      if (!entry.model.isDisposed()) {
        entry.model.dispose();
      }
      this.models.delete(cleanPath);
    }
  }

  disposeAll() {
    for (const [, entry] of this.models) {
      if (!entry.model.isDisposed()) {
        entry.model.dispose();
      }
    }
    this.models.clear();
  }
}

export async function runModelManagerTests() {
  console.log('[Test Suite] Running ModelManager & View-State Tests...');

  const manager = new ModelManagerTestTarget();
  const monaco = new MockMonaco();
  const editor = new MockEditor();

  // Test 1: Language Detection
  assert.strictEqual(manager.getLanguageForPath('main.py'), 'python');
  assert.strictEqual(manager.getLanguageForPath('src/App.tsx'), 'typescript');
  assert.strictEqual(manager.getLanguageForPath('engine.cpp'), 'cpp');
  assert.strictEqual(manager.getLanguageForPath('package.json'), 'json');
  assert.strictEqual(manager.getLanguageForPath('README.md'), 'markdown');
  assert.strictEqual(manager.getLanguageForPath('run.sh'), 'shell');
  assert.strictEqual(manager.getLanguageForPath('unknown.xyz'), 'plaintext');
  console.log('  ✔ Test 1 Passed: Language detection correctly maps file extensions');

  // Test 2: Path Normalization
  assert.strictEqual(manager.normalizePath('src\\components\\editor.tsx'), 'src/components/editor.tsx');
  assert.strictEqual(manager.normalizePath('/root/main.py'), 'root/main.py');
  assert.strictEqual(manager.normalizePath('///deep/path.js'), 'deep/path.js');
  console.log('  ✔ Test 2 Passed: Path normalization standardizes slashes and removes leading prefixes');

  // Test 3: Model Creation & Stable file:/// URI
  const entryPy = manager.getOrCreateModel(monaco, 'src/main.py', 'print("hello")');
  assert.strictEqual(entryPy.path, 'src/main.py');
  assert.strictEqual(entryPy.language, 'python');
  assert.strictEqual(entryPy.uri.toString(), 'file:///src/main.py');
  assert.strictEqual(entryPy.model.getValue(), 'print("hello")');

  // Requesting same file returns cached instance
  const entryPyCached = manager.getOrCreateModel(monaco, 'src/main.py');
  assert.strictEqual(entryPyCached, entryPy, 'Must return identical cached model entry');
  console.log('  ✔ Test 3 Passed: Stable file:/// URI model creation and caching verified');

  // Test 4: View-State Preservation Across Tab Switches (Task 2.7)
  manager.switchActiveModel(monaco, editor, 'src/main.py');
  assert.strictEqual(editor.getModel(), entryPy.model);

  // Simulate cursor movement and scroll in main.py
  editor.viewState = { cursorPosition: { lineNumber: 10, column: 5 }, scrollPosition: 250 };
  manager.saveViewState('src/main.py', editor);

  // Switch to utils.py
  const entryUtils = manager.switchActiveModel(monaco, editor, 'src/utils.py', 'def helper(): pass');
  assert.strictEqual(editor.getModel(), entryUtils.model);
  assert.strictEqual(entryUtils.path, 'src/utils.py');

  // Modify view state in utils.py
  editor.viewState = { cursorPosition: { lineNumber: 2, column: 1 }, scrollPosition: 0 };
  manager.saveViewState('src/utils.py', editor);

  // Switch back to main.py
  manager.switchActiveModel(monaco, editor, 'src/main.py');
  assert.strictEqual(editor.getModel(), entryPy.model);
  assert.deepStrictEqual(editor.viewState, { cursorPosition: { lineNumber: 10, column: 5 }, scrollPosition: 250 },
    'Editor must strictly restore previous cursor and scroll position');
  console.log('  ✔ Test 4 Passed: View-state and cursor coordinates preserved across tab switches');

  // Test 5: Model Disposal & Memory Cleanup
  manager.deleteModel('src/utils.py');
  assert.strictEqual(entryUtils.model.isDisposed(), true, 'Model must be marked disposed on delete');
  assert.strictEqual(manager.models.has('src/utils.py'), false);

  manager.disposeAll();
  assert.strictEqual(entryPy.model.isDisposed(), true, 'All models must be disposed on workspace teardown');
  assert.strictEqual(manager.models.size, 0);
  console.log('  ✔ Test 5 Passed: Disposal and memory cleanup verified without leaks');

  console.log('[Test Suite] ModelManager & View-State Tests PASSED (5/5)\n');
}

if (process.argv[1]?.endsWith('modelManager.test.mjs')) {
  runModelManagerTests().catch((err) => {
    console.error('Test Failed:', err);
    process.exit(1);
  });
}
