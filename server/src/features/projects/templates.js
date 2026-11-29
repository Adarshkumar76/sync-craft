export const VALID_TEMPLATE_TYPES = new Set([
  'BLANK',
  'SINGLE_SCRIPT',
  'NODE_FULLSTACK',
  'PYTHON_PROJECT',
]);

/**
 * Return starter WorkspaceFile definitions for a given Prisma TemplateType.
 */
export function getTemplateFiles(templateType) {
  switch (templateType) {
    case 'SINGLE_SCRIPT':
      return [
        {
          name: 'main.js',
          path: 'main.js',
          content: `// Sync-Craft Single Script Scratchpad\nfunction greet(name) {\n  return \`Hello, \${name} from Sync-Craft!\`;\n}\n\nconsole.log(greet('Developer'));\n`,
        },
      ];
    case 'NODE_FULLSTACK':
      return [
        {
          name: 'index.js',
          path: 'index.js',
          content: `import http from 'node:http';\n\nconst server = http.createServer((_req, res) => {\n  res.writeHead(200, { 'Content-Type': 'application/json' });\n  res.end(JSON.stringify({ service: 'sync-craft-app', ok: true }));\n});\n\nserver.listen(3001, () => {\n  console.log('Preview server listening on port 3001');\n});\n`,
        },
        {
          name: 'package.json',
          path: 'package.json',
          content: `{\n  "name": "sync-craft-node-app",\n  "version": "1.0.0",\n  "type": "module",\n  "scripts": {\n    "start": "node index.js"\n  }\n}\n`,
        },
      ];
    case 'PYTHON_PROJECT':
      return [
        {
          name: 'main.py',
          path: 'main.py',
          content: `# Sync-Craft Collaborative Python Workspace\nimport sys\nfrom utils import format_output\n\ndef main():\n    print(format_output("Executing inside Sync-Craft Python runtime"))\n    print(f"Python Version: {sys.version.split()[0]}")\n\nif __name__ == "__main__":\n    main()\n`,
        },
        {
          name: 'utils.py',
          path: 'utils.py',
          content: `def format_output(message: str) -> str:\n    return f"[Sync-Craft] {message.strip()}"\n`,
        },
      ];
    case 'BLANK':
    default:
      return [
        {
          name: 'README.md',
          path: 'README.md',
          content: `# New Sync-Craft Workspace\n\nStart collaborating in real time.\n`,
        },
      ];
  }
}
