import http from 'http';
import { URL } from 'url';
import jwt from 'jsonwebtoken';
import { WebSocketServer, WebSocket } from 'ws';
import pool from '../config/db';
import { IAuthPayload, IUserRow, UserRole } from '../models/types';

export interface LiveCameraStreamInfo {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  punchIn: string | null;
  startedAt: string;
  lastFrameAt: string;
  latestFrame: string | null;
}

interface InternalCameraStream extends LiveCameraStreamInfo {
  broadcasterSocket: WebSocket;
}

const activeStreams = new Map<number, InternalCameraStream>();
const viewerSockets = new Set<WebSocket>();

const getJwtSecret = (): string =>
  process.env.JWT_SECRET || 'super_secret_oms_jwt_key_2026_xyz987';

const serializeStream = (stream: InternalCameraStream): LiveCameraStreamInfo => ({
  userId: stream.userId,
  name: stream.name,
  email: stream.email,
  role: stream.role,
  department: stream.department,
  punchIn: stream.punchIn,
  startedAt: stream.startedAt,
  lastFrameAt: stream.lastFrameAt,
  latestFrame: stream.latestFrame,
});

const broadcastToViewers = (payload: unknown): void => {
  const message = JSON.stringify(payload);
  for (const client of viewerSockets) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
};

export const getActiveCameraStreams = (includeFrame = false): LiveCameraStreamInfo[] => {
  return Array.from(activeStreams.values()).map((stream) => ({
    ...serializeStream(stream),
    latestFrame: includeFrame ? stream.latestFrame : null,
  }));
};

export const stopUserCameraStream = (userId: number): void => {
  const existing = activeStreams.get(userId);
  if (!existing) return;

  activeStreams.delete(userId);
  broadcastToViewers({ type: 'stream:stopped', userId });

  if (existing.broadcasterSocket.readyState === WebSocket.OPEN) {
    existing.broadcasterSocket.send(JSON.stringify({ type: 'stream:force-stop' }));
  }
};

export const initCameraWebSocketServer = (server: http.Server): WebSocketServer => {
  const wss = new WebSocketServer({
    server,
    path: '/ws/camera',
    maxPayload: 1024 * 1024, // 1 MB max frame message
  });

  // Heartbeat to clean up dropped browser tabs/networks
  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const tracked = client as WebSocket & { isAlive?: boolean };
      if (tracked.isAlive === false) {
        tracked.terminate();
        continue;
      }
      tracked.isAlive = false;
      tracked.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  wss.on('connection', async (ws: WebSocket, req: http.IncomingMessage) => {
    const trackedWs = ws as WebSocket & { isAlive?: boolean };
    trackedWs.isAlive = true;
    trackedWs.on('pong', () => {
      trackedWs.isAlive = true;
    });

    try {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      const token = parsedUrl.searchParams.get('token');
      const mode = parsedUrl.searchParams.get('mode') || 'broadcast';

      if (!token) {
        ws.close(1008, 'Authentication token required');
        return;
      }

      const decoded = jwt.verify(token, getJwtSecret()) as IAuthPayload;

      // Viewers MUST be Admin or Manager only
      if (mode === 'view') {
        if (decoded.role !== 'admin' && decoded.role !== 'manager') {
          ws.close(1008, 'Forbidden: Only Admin and Manager can view live cameras');
          return;
        }

        viewerSockets.add(ws);
        ws.send(
          JSON.stringify({
            type: 'streams:snapshot',
            streams: Array.from(activeStreams.values()).map(serializeStream),
          })
        );

        ws.on('close', () => {
          viewerSockets.delete(ws);
        });
        ws.on('error', () => {
          viewerSockets.delete(ws);
        });
        return;
      }

      // Broadcaster mode (employee punching in)
      let department = 'General';
      try {
        const [rows] = await pool.query<IUserRow[]>(
          'SELECT department FROM users WHERE id = ? LIMIT 1',
          [decoded.id]
        );
        if (rows.length > 0 && rows[0].department) {
          department = rows[0].department;
        }
      } catch (dbErr) {
        console.error('Failed to resolve department for camera stream:', dbErr);
      }

      const stopIfCurrent = () => {
        const current = activeStreams.get(decoded.id);
        if (current && current.broadcasterSocket === ws) {
          activeStreams.delete(decoded.id);
          broadcastToViewers({ type: 'stream:stopped', userId: decoded.id });
        }
      };

      ws.on('message', (raw) => {
        try {
          const data = JSON.parse(raw.toString());

          if (data.type === 'stream:start') {
            const now = new Date().toISOString();
            const streamEntry: InternalCameraStream = {
              userId: decoded.id,
              name: decoded.name,
              email: decoded.email,
              role: decoded.role,
              department,
              punchIn: typeof data.punchIn === 'string' ? data.punchIn : null,
              startedAt: now,
              lastFrameAt: now,
              latestFrame: null,
              broadcasterSocket: ws,
            };

            activeStreams.set(decoded.id, streamEntry);
            broadcastToViewers({
              type: 'stream:started',
              stream: serializeStream(streamEntry),
            });
            return;
          }

          if (data.type === 'stream:frame') {
            if (
              typeof data.frame !== 'string' ||
              !data.frame.startsWith('data:image/') ||
              data.frame.length > 750_000
            ) {
              return;
            }

            let existing = activeStreams.get(decoded.id);
            const now = new Date().toISOString();

            if (!existing || existing.broadcasterSocket !== ws) {
              existing = {
                userId: decoded.id,
                name: decoded.name,
                email: decoded.email,
                role: decoded.role,
                department,
                punchIn: typeof data.punchIn === 'string' ? data.punchIn : null,
                startedAt: now,
                lastFrameAt: now,
                latestFrame: data.frame,
                broadcasterSocket: ws,
              };
              activeStreams.set(decoded.id, existing);
              broadcastToViewers({
                type: 'stream:started',
                stream: serializeStream(existing),
              });
              return;
            }

            existing.latestFrame = data.frame;
            existing.lastFrameAt = now;
            if (typeof data.punchIn === 'string' && !existing.punchIn) {
              existing.punchIn = data.punchIn;
            }

            broadcastToViewers({
              type: 'stream:frame',
              userId: decoded.id,
              frame: data.frame,
              lastFrameAt: now,
            });
            return;
          }

          if (data.type === 'stream:stop') {
            stopIfCurrent();
          }
        } catch {
          // Ignore malformed JSON packets
        }
      });

      ws.on('close', stopIfCurrent);
      ws.on('error', stopIfCurrent);
    } catch {
      ws.close(1008, 'Invalid or expired authentication token');
    }
  });

  return wss;
};
