import { Server } from 'socket.io';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { verifyJwt } from '../utils/jwt.js';

let ioInstance = null;

const chatJoinSchema = z.object({ requestId: z.string().min(1).max(100) }).strict();
const chatSendSchema = z
  .object({
    requestId: z.string().min(1).max(100),
    text: z.string().trim().min(1).max(2000),
  })
  .strict();
const conversationJoinSchema = z
  .object({ conversationId: z.string().min(1).max(100) })
  .strict();

function createSocketEventLimiter(maxEvents = 20, windowMs = 10000) {
  let count = 0;
  let resetAt = Date.now() + windowMs;
  return () => {
    const now = Date.now();
    if (now >= resetAt) {
      count = 0;
      resetAt = now + windowMs;
    }
    count += 1;
    return count <= maxEvents;
  };
}

async function isContestModeActive() {
  const setting = await prisma.appSetting.findUnique({
    where: { key: 'contestMode' },
    select: { value: true },
  });
  return setting?.value === 'true';
}

async function canAccessRequestChat(userId, requestId) {
  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: { learnerId: true, mentorId: true },
  });
  if (!request) return false;
  return request.learnerId === userId || request.mentorId === userId;
}

export function initSocket(httpServer) {
  const rawOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowedOrigins = new Set(rawOrigins);
  for (const origin of rawOrigins) {
    try {
      const u = new URL(origin);
      if (u.hostname.startsWith('www.')) {
        allowedOrigins.add(`${u.protocol}//${u.hostname.slice(4)}${u.port ? `:${u.port}` : ''}`);
      } else if (u.hostname !== 'localhost' && !/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) {
        allowedOrigins.add(`${u.protocol}//www.${u.hostname}${u.port ? `:${u.port}` : ''}`);
      }
    } catch {
      // ignore malformed origin
    }
  }

  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS_NOT_ALLOWED'), false);
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
        return next(new Error('UNAUTHENTICATED'));
      }

      let payload;
      try {
        payload = verifyJwt(token);
      } catch {
        return next(new Error('UNAUTHENTICATED'));
      }

      if (!payload || typeof payload.sub !== 'string' || !payload.sub) {
        return next(new Error('UNAUTHENTICATED'));
      }

      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          role: true,
          isSuspended: true,
          emailVerified: true,
          tokenVersion: true,
        },
      });

      if (!user) {
        return next(new Error('UNAUTHENTICATED'));
      }

      if (typeof user.tokenVersion === 'number' && payload.tv !== user.tokenVersion) {
        return next(new Error('UNAUTHENTICATED'));
      }

      if (user.isSuspended || user.emailVerified === false) {
        return next(new Error('FORBIDDEN'));
      }

      socket.user = { id: user.id, role: user.role };
      return next();
    } catch {
      return next(new Error('UNAUTHENTICATED'));
    }
  });

  io.on('connection', (socket) => {
    const allowEvent = createSocketEventLimiter();
    socket.join(`user:${socket.user.id}`);

    socket.on('chat:join', async (payload, ack) => {
      try {
        if (!allowEvent()) {
          if (typeof ack === 'function') ack({ ok: false, error: 'RATE_LIMITED' });
          return;
        }
        const parsed = chatJoinSchema.safeParse(payload);
        if (!parsed.success) {
          if (typeof ack === 'function') ack({ ok: false, error: 'VALIDATION_ERROR' });
          return;
        }

        const allowed = await canAccessRequestChat(socket.user.id, parsed.data.requestId);
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }
        socket.join(`chat:${parsed.data.requestId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'INTERNAL_ERROR' });
      }
    });

    socket.on('chat:send', async (payload, ack) => {
      try {
        if (!allowEvent()) {
          if (typeof ack === 'function') ack({ ok: false, error: 'RATE_LIMITED' });
          return;
        }
        const parsed = chatSendSchema.safeParse(payload);
        if (!parsed.success) {
          if (typeof ack === 'function') ack({ ok: false, error: 'VALIDATION_ERROR' });
          return;
        }

        if (await isContestModeActive()) {
          if (typeof ack === 'function') ack({ ok: false, error: 'CONTEST_MODE_ACTIVE' });
          return;
        }

        const allowed = await canAccessRequestChat(socket.user.id, parsed.data.requestId);
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }

        io.to(`chat:${parsed.data.requestId}`).emit('chat:message', {
          requestId: parsed.data.requestId,
          senderId: socket.user.id,
          senderRole: socket.user.role,
          text: parsed.data.text,
          createdAt: new Date().toISOString(),
        });

        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'INTERNAL_ERROR' });
      }
    });

    socket.on('conversation:join', async (payload, ack) => {
      try {
        if (!allowEvent()) {
          if (typeof ack === 'function') ack({ ok: false, error: 'RATE_LIMITED' });
          return;
        }
        const parsed = conversationJoinSchema.safeParse(payload);
        if (!parsed.success) {
          if (typeof ack === 'function') ack({ ok: false, error: 'VALIDATION_ERROR' });
          return;
        }

        const conv = await prisma.conversation.findUnique({
          where: { id: parsed.data.conversationId },
          select: { learnerId: true, mentorId: true },
        });
        if (!conv || (conv.learnerId !== socket.user.id && conv.mentorId !== socket.user.id)) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }

        socket.join(`conversation:${parsed.data.conversationId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'INTERNAL_ERROR' });
      }
    });
  });

  ioInstance = io;
  return io;
}

export function emitToRoom(room, event, payload) {
  if (!ioInstance || !room) return;
  ioInstance.to(room).emit(event, payload);
}

export function emitNotification(userId, { type, requestId = null, message }) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit('notification:new', {
    type,
    requestId,
    message,
    createdAt: new Date().toISOString(),
  });
}

export function emitContestModeChanged(enabled) {
  if (!ioInstance) return;
  ioInstance.emit('contest-mode:changed', { enabled });
}
