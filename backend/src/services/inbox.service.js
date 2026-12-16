import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { emitToRoom, emitNotification } from '../sockets/index.js';

export function computeConversationPriority({
  unreadCount = 0,
  waitingHours = 0,
  targetContestDate = null,
  requestAgeHours = 0,
  isPinned = false,
}) {
  let priorityScore = 0;
  const reasons = [];

  if (isPinned) {
    priorityScore += 40;
    reasons.push('Pinned by mentor');
  }

  if (unreadCount > 0) {
    priorityScore += Math.min(unreadCount * 10, 30);
    reasons.push(`${unreadCount} unread message(s)`);
  }

  if (waitingHours >= 24) {
    priorityScore += 25;
    reasons.push('Waiting >24h for mentor response');
  } else if (waitingHours >= 6) {
    priorityScore += 10;
    reasons.push('Waiting >6h for mentor response');
  }

  if (targetContestDate) {
    const hoursUntilContest =
      (new Date(targetContestDate).getTime() - Date.now()) / (1000 * 60 * 60);
    if (hoursUntilContest >= 0 && hoursUntilContest <= 48) {
      priorityScore += 35;
      reasons.push('Upcoming contest within 48h');
    } else if (hoursUntilContest > 48 && hoursUntilContest <= 168) {
      priorityScore += 15;
      reasons.push('Upcoming contest within 7 days');
    }
  }

  if (requestAgeHours >= 48) {
    priorityScore += 15;
    reasons.push('Unresolved request >48h old');
  }

  let priorityLevel = 'LOW';
  if (priorityScore >= 70) priorityLevel = 'URGENT';
  else if (priorityScore >= 40) priorityLevel = 'HIGH';
  else if (priorityScore >= 15) priorityLevel = 'NORMAL';

  return { priorityScore, priorityLevel, reasons };
}

export async function getOrCreateConversation({ requestId = null, learnerId, mentorId }) {
  if (requestId) {
    const existing = await prisma.conversation.findUnique({ where: { requestId } });
    if (existing) return existing;
  }

  return prisma.conversation.create({
    data: {
      requestId,
      learnerId,
      mentorId,
      participants: {
        create: [{ userId: learnerId }, { userId: mentorId }],
      },
    },
  });
}

export async function getMentorInbox(mentorId, { category = 'all', search } = {}) {
  const conversations = await prisma.conversation.findMany({
    where: {
      mentorId,
      isArchived: false,
      ...(search
        ? {
            OR: [
              { learner: { name: { contains: search, mode: 'insensitive' } } },
              { request: { problemName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    include: {
      learner: { select: { id: true, name: true } },
      request: {
        select: {
          id: true,
          status: true,
          problemName: true,
          targetContestDate: true,
          createdAt: true,
        },
      },
      participants: {
        where: { userId: mentorId },
        select: { unreadCount: true, lastReadAt: true },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
  });

  const nowMs = Date.now();
  const enriched = conversations.map((conv) => {
    const unreadCount = conv.participants[0]?.unreadCount ?? 0;
    const lastMessage = conv.messages[0] ?? null;
    const waitingHours =
      lastMessage && lastMessage.senderId !== mentorId
        ? (nowMs - new Date(lastMessage.createdAt).getTime()) / (1000 * 60 * 60)
        : 0;
    const requestAgeHours = conv.request
      ? (nowMs - new Date(conv.request.createdAt).getTime()) / (1000 * 60 * 60)
      : 0;

    const priority = computeConversationPriority({
      unreadCount,
      waitingHours,
      targetContestDate: conv.request?.targetContestDate ?? null,
      requestAgeHours,
      isPinned: conv.isPinned,
    });

    return {
      id: conv.id,
      requestId: conv.requestId,
      learner: conv.learner,
      requestStatus: conv.request?.status ?? null,
      problemName: conv.request?.problemName ?? null,
      isPinned: conv.isPinned,
      unreadCount,
      lastMessage: lastMessage
        ? { id: lastMessage.id, body: lastMessage.body, createdAt: lastMessage.createdAt }
        : null,
      lastActivityAt: conv.lastMessageAt ?? conv.updatedAt,
      ...priority,
    };
  });

  const filtered = enriched.filter((item) => {
    if (category === 'unread') return item.unreadCount > 0;
    if (category === 'priority')
      return item.priorityLevel === 'URGENT' || item.priorityLevel === 'HIGH';
    if (category === 'new') return item.requestStatus === 'OPEN';
    if (category === 'in_progress') return item.requestStatus === 'ASSIGNED';
    if (category === 'waiting') return item.requestStatus === 'ANSWERED';
    if (category === 'completed') return item.requestStatus === 'CLOSED';
    return true;
  });

  filtered.sort((a, b) => b.priorityScore - a.priorityScore);
  return { items: filtered };
}

async function assertConversationMember(userId, conversationId) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });
  if (!conv) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }
  if (conv.learnerId !== userId && conv.mentorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this conversation');
  }
  return conv;
}

export async function listMessages(userId, conversationId) {
  await assertConversationMember(userId, conversationId);

  const items = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  return { items };
}

export async function sendMessage(userId, conversationId, body) {
  const conv = await assertConversationMember(userId, conversationId);
  const recipientId = conv.learnerId === userId ? conv.mentorId : conv.learnerId;

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: {
        conversationId,
        senderId: userId,
        body,
      },
    });

    await tx.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: created.createdAt },
    });

    await tx.conversationParticipant.upsert({
      where: { conversationId_userId: { conversationId, userId: recipientId } },
      create: { conversationId, userId: recipientId, unreadCount: 1 },
      update: { unreadCount: { increment: 1 } },
    });

    return created;
  });

  emitToRoom(`conversation:${conversationId}`, 'message:new', {
    conversationId,
    message,
  });
  emitNotification(recipientId, {
    type: 'MESSAGE_NEW',
    requestId: conv.requestId,
    message: 'You have a new message',
  });
  emitToRoom(`user:${conv.mentorId}`, 'mentor:inbox-updated', { conversationId });

  return { message };
}

export async function markConversationRead(userId, conversationId) {
  await assertConversationMember(userId, conversationId);

  await prisma.conversationParticipant.upsert({
    where: { conversationId_userId: { conversationId, userId } },
    create: { conversationId, userId, unreadCount: 0, lastReadAt: new Date() },
    update: { unreadCount: 0, lastReadAt: new Date() },
  });

  emitToRoom(`conversation:${conversationId}`, 'message:read', {
    conversationId,
    userId,
    readAt: new Date().toISOString(),
  });

  return { ok: true };
}

export async function updateConversation(userId, conversationId, updates) {
  await assertConversationMember(userId, conversationId);

  const conversation = await prisma.conversation.update({
    where: { id: conversationId },
    data: updates,
  });

  return { conversation };
}
