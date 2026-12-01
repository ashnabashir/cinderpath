import { type FastifyInstance } from 'fastify';
import { type WebSocket } from '@fastify/websocket';

interface Connection {
  ws: WebSocket;
  userId: string;
  workspaceId: string;
}

const connections = new Map<string, Connection>();

export function setupWebSocket(fastify: FastifyInstance) {
  fastify.get('/ws', { websocket: true }, (socket, request) => {
    const userId = request.session.userId;
    const workspaceId = request.session.workspaceId;

    if (!userId || !workspaceId) {
      socket.close();
      return;
    }

    const connectionId = `${userId}-${Date.now()}`;
    connections.set(connectionId, { ws: socket, userId, workspaceId });

    socket.on('close', () => {
      connections.delete(connectionId);
    });

    socket.on('error', () => {
      connections.delete(connectionId);
    });
  });
}

export function broadcastToWorkspace(workspaceId: string, event: string, data: unknown) {
  for (const conn of connections.values()) {
    if (conn.workspaceId === workspaceId && conn.ws.readyState === 1) {
      conn.ws.send(JSON.stringify({ event, data }));
    }
  }
}
