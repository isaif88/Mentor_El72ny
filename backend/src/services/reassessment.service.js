import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { createAndEmitNotification } from './notification.service.js';

export async function scheduleReassessment(adminId, mentorId, { reason, deadlineDays = 7 }) {
  const mentor = await prisma.user.findUnique({
    where: { id: mentorId },
    select: { id: true, role: true },
  });
  if (!mentor || mentor.role !== 'MENTOR') {
    throw new AppError(404, 'NOT_FOUND', 'Mentor not found');
  }

  const deadline = new Date(Date.now() + deadlineDays * 24 * 60 * 60 * 1000);

  const reassessment = await prisma.$transaction(async (tx) => {
    const created = await tx.reassessment.create({
      data: {
        mentorId,
        reason,
        deadline,
        status: 'PENDING',
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: 'REASSESSMENT_SCHEDULED',
        targetType: 'Reassessment',
        targetId: created.id,
        metadata: { mentorId, reason, deadline },
      },
    });

    return created;
  });

  await createAndEmitNotification(mentorId, {
    type: 'REASSESSMENT_SCHEDULED',
    message: `A mentor reassessment has been scheduled: ${reason}`,
  });

  return { reassessment };
}

export async function completeReassessment(adminId, reassessmentId, { status, score }) {
  const existing = await prisma.reassessment.findUnique({
    where: { id: reassessmentId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Reassessment not found');
  }
  if (existing.status !== 'PENDING') {
    throw new AppError(409, 'CONFLICT', 'Reassessment is already finalized');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.reassessment.update({
      where: { id: reassessmentId },
      data: {
        status,
        score: score ?? null,
        completedAt: new Date(),
      },
    });

    if (status === 'FAILED' || status === 'EXPIRED') {
      await tx.mentorProfile.updateMany({
        where: { userId: existing.mentorId },
        data: { status: 'REJECTED', isAcceptingRequests: false },
      });

      await tx.user.update({
        where: { id: existing.mentorId },
        data: { role: 'LEARNER' },
      });

      await tx.roleTransitionHistory.create({
        data: {
          userId: existing.mentorId,
          fromRole: 'MENTOR',
          toRole: 'LEARNER',
          reason: `Mentor reassessment ${status.toLowerCase()}`,
        },
      });

      await tx.helpRequest.updateMany({
        where: {
          mentorId: existing.mentorId,
          status: { in: ['ASSIGNED', 'ANSWERED'] },
        },
        data: { reassignmentFlagged: true },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: 'REASSESSMENT_COMPLETED',
        targetType: 'Reassessment',
        targetId: reassessmentId,
        metadata: { mentorId: existing.mentorId, status, score },
      },
    });

    return saved;
  });

  return { reassessment: updated };
}
