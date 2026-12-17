import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { emitNotification } from '../sockets/index.js';

export async function createAndEmitNotification(userId, { type, requestId = null, message }) {
  if (!userId) return null;

  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      requestId,
      message,
    },
  });

  emitNotification(userId, { type, requestId, message });
  return notification;
}

export async function listNotifications(userId, { unreadOnly = false } = {}) {
  const where = { userId };
  if (unreadOnly) where.isRead = false;

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { items, unreadCount };
}

export async function markNotificationRead(userId, id) {
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  }
  if (existing.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this notification');
  }

  const notification = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

  return { notification };
}

export async function markAllNotificationsRead(userId) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { ok: true };
}
