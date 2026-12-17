import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';

let ioInstance = null;

async function canAccessRequestChat(userId, requestId) {
  if (!requestId || typeof requestId !== 'string') {
    return false;
  }

  const request = await prisma.helpRequest.findUnique({
    where: { id: requestId },
    select: { learnerId: true, mentorId: true },
  });

  if (!request) {
    return false;
  }

  return request.learnerId === userId || request.mentorId === userId;
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== 'string') {
        return next(new Error('UNAUTHENTICATED'));
      }

      const secret = process.env.JWT_SECRET;
      if (!secret) {
        return next(new Error('INTERNAL_ERROR'));
      }

      let payload;
      try {
        payload = jwt.verify(token, secret);
      } catch {
        return next(new Error('UNAUTHENTICATED'));
      }

      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true, isSuspended: true },
      });

      if (!user || user.isSuspended) {
        return next(new Error('FORBIDDEN'));
      }

      socket.user = { id: user.id, role: user.role };
      return next();
    } catch (err) {
      return next(err);
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);

    socket.on('chat:join', async (payload, ack) => {
      try {
        const requestId = payload?.requestId;
        const allowed = await canAccessRequestChat(socket.user.id, requestId);
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }
        socket.join(`chat:${requestId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'INTERNAL_ERROR' });
      }
    });

    socket.on('chat:send', async (payload, ack) => {
      try {
        const requestId = payload?.requestId;
        const rawText = payload?.text;
        const text = typeof rawText === 'string' ? rawText.trim() : '';

        if (!text || text.length > 2000) {
          if (typeof ack === 'function') ack({ ok: false, error: 'VALIDATION_ERROR' });
          return;
        }

        const allowed = await canAccessRequestChat(socket.user.id, requestId);
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }

        io.to(`chat:${requestId}`).emit('chat:message', {
          requestId,
          senderId: socket.user.id,
          senderRole: socket.user.role,
          text,
          createdAt: new Date().toISOString(),
        });

        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, error: 'INTERNAL_ERROR' });
      }
    });

    socket.on('conversation:join', async (payload, ack) => {
      try {
        const conversationId = payload?.conversationId;
        if (!conversationId || typeof conversationId !== 'string') {
          if (typeof ack === 'function') ack({ ok: false, error: 'VALIDATION_ERROR' });
          return;
        }

        const conv = await prisma.conversation.findUnique({
          where: { id: conversationId },
          select: { learnerId: true, mentorId: true },
        });
        if (!conv || (conv.learnerId !== socket.user.id && conv.mentorId !== socket.user.id)) {
          if (typeof ack === 'function') ack({ ok: false, error: 'FORBIDDEN' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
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
