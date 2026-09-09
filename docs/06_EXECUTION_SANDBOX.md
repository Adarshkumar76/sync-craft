# Execution Sandbox Pipeline - Sync-Craft

## 1. Local Container Bootstrapping

```bash
docker run -d   --name sync-craft-runner   -p 2000:2000   --privileged   --memory="256m"   --cpus="0.5"   --pids-limit=64   ghcr.io/engineer-man/piston

docker exec -it sync-craft-runner piston-cli install python
docker exec -it sync-craft-runner piston-cli install node
docker exec -it sync-craft-runner piston-cli install gcc
```

## 2. Execution Controller

The backend controller is expected at `server/src/execution/pistonProxy.js` and calls the Piston API at `http://localhost:2000/api/v2/execute`.

Expected request fields:

```json
{
  "language": "python",
  "files": [{ "name": "main.py", "content": "print('hello')" }],
  "entrypoint": "main.py",
  "stdin": ""
}
```

The supplied implementation returns:

```json
{
  "stdout": "...",
  "stderr": "...",
  "output": "...",
  "exitCode": 0
}
```

Reject requests where `language` or `code` is missing.

## 3. Remote Collaboration Tunnel

```bash
npx cloudflared tunnel --url http://localhost:5000
```

The generated tunnel address is used by remote peers. The supplied environment shape is:

```env
NEXT_PUBLIC_WS_URL=wss://<tunnel-host>
NEXT_PUBLIC_API_URL=https://<tunnel-host>
```

## 4. Execution Flow

```text
Active editor buffer
        ↓
Run Code action
        ↓
Express /api/execute
        ↓
Piston container :2000
        ↓
stdout / stderr / exit code
        ↓
Xterm.js terminal
```


## 5. Multi-File Workspace Payload

The execution proxy must forward the full workspace needed by the selected entrypoint rather than a single active tab. This preserves imports and relative file dependencies.

```js
export async function executeCode(req, res) {
  const { language, files, entrypoint } = req.body;

  if (!language || !Array.isArray(files) || files.length === 0 || !entrypoint) {
    return res.status(400).json({ error: 'Language, files, and entrypoint are required.' });
  }

  const response = await fetch(PISTON_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language,
      version: '*',
      files: files.map(file => ({
        name: file.name,
        content: file.content
      })),
      stdin: '',
      args: [entrypoint]
    })
  });

  const data = await response.json();
  return res.json({
    stdout: data.run.stdout,
    stderr: data.run.stderr,
    output: data.run.output,
    exitCode: data.run.code
  });
}
```

The application layer is responsible for collecting the current Yjs-backed workspace tree and serializing it into this payload. Never send untrusted absolute paths or traversal sequences such as `../` into the sandbox.

## 6. Live Preview

For full-stack projects, the execution/preview subsystem may expose a development-server URL which is rendered inside an iframe. Preview lifecycle, URL generation, and process isolation must be handled server-side.

## 7. Standard Input and Interactive Programs

The HTTP execute endpoint is batch-oriented rather than a persistent PTY. Provide a clearly labeled Standard Input (stdin) panel for pre-supplied input. Send the text as the `stdin` field in the Piston payload. Do not claim true character-by-character interactive terminal input unless a separate PTY/WebSocket execution service exists.

```js
body: JSON.stringify({
  language,
  version: '*',
  files: files.map(file => ({ name: file.name, content: file.content })),
  stdin: 'Rahul\n',
  args: []
})
```
