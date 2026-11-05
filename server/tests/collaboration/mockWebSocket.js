import { EventEmitter } from 'events';

/**
 * Creates a pair of interconnected mock WebSockets for rigorous in-memory testing.
 * Enforces strict binary arraybuffer transport and socket lifecycle transitions.
 */
export function createMockWebSocketPair() {
  const clientSide = new EventEmitter();
  const serverSide = new EventEmitter();

  clientSide.binaryType = 'arraybuffer';
  serverSide.binaryType = 'arraybuffer';

  clientSide.readyState = 1; // WebSocket.OPEN
  serverSide.readyState = 1; // WebSocket.OPEN

  // Client -> Server send
  clientSide.send = (data) => {
    if (clientSide.readyState !== 1) {
      throw new Error(`Cannot send from client: WebSocket is not open (readyState: ${clientSide.readyState})`);
    }
    setImmediate(() => {
      serverSide.emit('message', data);
    });
  };

  // Server -> Client send
  serverSide.send = (data) => {
    if (serverSide.readyState !== 1) {
      throw new Error(`Cannot send from server: WebSocket is not open (readyState: ${serverSide.readyState})`);
    }
    setImmediate(() => {
      clientSide.emit('message', data);
    });
  };

  clientSide.close = () => {
    clientSide.readyState = 3; // CLOSED
    serverSide.readyState = 3; // CLOSED
    setImmediate(() => {
      clientSide.emit('close');
      serverSide.emit('close');
    });
  };

  serverSide.close = () => {
    clientSide.close();
  };

  serverSide.terminate = () => {
    serverSide.close();
  };

  serverSide.ping = () => {
    setImmediate(() => {
      clientSide.emit('ping');
      serverSide.emit('pong');
    });
  };

  return { clientSide, serverSide };
}

