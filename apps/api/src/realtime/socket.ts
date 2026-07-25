import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { verifyAccessToken } from '../services/jwt.service.js';
import { logger } from '../utils/logger.js';

/**
 * Realtime fan-out. Clients authenticate with their access token and are
 * joined to a room per tenant (`tenant:<id>`) plus a personal room
 * (`user:<id>`) so notifications can be targeted.
 *
 * Events are advisory ("something changed") — the client refetches through
 * TanStack Query rather than trusting a payload, which keeps RLS authoritative.
 */
let io: Server | null = null;

const tenantRoom = (tenantId: string) => `tenant:${tenantId}`;
const userRoom = (userId: string) => `user:${userId}`;

export function initRealtime(server: HttpServer): Server {
  io = new Server(server, {
    cors: { origin: true, credentials: true },
    path: '/socket.io',
  });

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('unauthorized'));
    try {
      const claims = verifyAccessToken(token);
      socket.data.tenantId = claims.tenant_id;
      socket.data.userId = claims.sub;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const { tenantId, userId } = socket.data as { tenantId: string; userId: string };
    socket.join(tenantRoom(tenantId));
    socket.join(userRoom(userId));
    logger.debug({ userId, tenantId }, 'socket connected');
  });

  logger.info('Realtime (Socket.io) ready');
  return io;
}

/** Broadcast a change to everyone in the tenant. */
export function emitToTenant(tenantId: string, event: string, payload?: unknown): void {
  io?.to(tenantRoom(tenantId)).emit(event, payload ?? {});
}

/** Send an event to one user (their notification inbox). */
export function emitToUser(userId: string, event: string, payload?: unknown): void {
  io?.to(userRoom(userId)).emit(event, payload ?? {});
}
