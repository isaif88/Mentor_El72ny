import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { emitContestModeChanged, emitNotification } from '../sockets/index.js';
import { sendMentorApprovedEmail, sendMentorRejectedEmail } from './email.service.js';
import { readRecording } from './storage/recordingStorage.js';

function formatAdminMentor(mentorProfile) {
  return {
    id: mentorProfile.user.id,
    name: mentorProfile.user.name,
    username: mentorProfile.user.username || null,
    email: mentorProfile.user.email,
    isSuspended: Boolean(mentorProfile.user.isSuspended),
    inContest: Boolean(mentorProfile.user.inContest),
    inContestId: mentorProfile.user.inContestId || null,
    inContestName: mentorProfile.user.inContestName || null,
    status: mentorProfile.status,
    cfHandle: mentorProfile.cfHandle,
    cfVerified: mentorProfile.cfVerified,
    cfRating: mentorProfile.cfRating,
  };
}

async function findMentorByIdOrUserId(id) {
  return prisma.mentorProfile.findFirst({
    where: {
      OR: [{ userId: id }, { id }],
    },
    include: {
      user: {
        select: { id: true, name: true, username: true, email: true, isSuspended: true },
      },
    },
  });
}

export async function listMentors({ status, page, limit }) {
  const where = status ? { status } : {};
  const skip = (page - 1) * limit;

  const [rows, total] = await Promise.all([
    prisma.mentorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            isSuspended: true,
            inContest: true,
            inContestId: true,
            inContestName: true,
          },
        },
      },
      orderBy: { user: { createdAt: 'desc' } },
      skip,
      take: limit,
    }),
    prisma.mentorProfile.count({ where }),
  ]);

  return {
    items: rows.map(formatAdminMentor),
    page,
    limit,
    total,
  };
}

export async function approveMentor(id) {
  const mentor = await findMentorByIdOrUserId(id);
  if (!mentor) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor not found');
  }

  if (!mentor.cfVerified) {
    throw new AppError(
      409,
      'CONFLICT',
      'Mentor Codeforces handle must be verified before approval'
    );
  }

  const updated = await prisma.mentorProfile.update({
    where: { id: mentor.id },
    data: { status: 'APPROVED' },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  emitNotification(updated.user.id, {
    type: 'MENTOR_APPROVED',
    requestId: null,
    message: 'Your mentor application has been approved!',
  });

  void sendMentorApprovedEmail(updated.user.email, updated.user.name);

  return formatAdminMentor(updated);
}

export async function rejectMentor(id, reason) {
  const mentor = await findMentorByIdOrUserId(id);
  if (!mentor) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor not found');
  }

  const updated = await prisma.mentorProfile.update({
    where: { id: mentor.id },
    data: { status: 'REJECTED' },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  emitNotification(updated.user.id, {
    type: 'MENTOR_REJECTED',
    requestId: null,
    message: `Your mentor application was rejected: ${reason}`,
  });

  void sendMentorRejectedEmail(updated.user.email, updated.user.name, reason);

  return formatAdminMentor(updated);
}

export async function getContestMode() {
  const setting = await prisma.appSetting.findUnique({
    where: { key: 'contestMode' },
    select: { value: true },
  });
  return { enabled: setting?.value === 'true' };
}

export async function setContestMode(enabled) {
  await prisma.appSetting.upsert({
    where: { key: 'contestMode' },
    update: { value: enabled ? 'true' : 'false' },
    create: { key: 'contestMode', value: enabled ? 'true' : 'false' },
  });
  emitContestModeChanged(enabled);
  return { enabled };
}

export async function listUsers({ role, search, page, limit }) {
  const where = {
    ...(role ? { role } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        isSuspended: true,
        inContest: true,
        inContestId: true,
        inContestName: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, page, limit, total };
}

export async function updateUserStatus(adminId, userId, { isSuspended, reason }) {
  if (adminId === userId && isSuspended) {
    throw new AppError(400, 'VALIDATION_ERROR', 'You cannot deactivate your own admin account');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  if (user.role === 'ADMIN' && isSuspended) {
    throw new AppError(403, 'FORBIDDEN', 'You cannot deactivate another admin account');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({
      where: { id: userId },
      data: {
        isSuspended,
        ...(isSuspended ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        isSuspended: true,
        inContest: true,
        inContestId: true,
        inContestName: true,
        createdAt: true,
      },
    });

    await tx.accountStatusHistory.create({
      data: {
        userId,
        isSuspended,
        reason,
        actorId: adminId,
      },
    });

    if (isSuspended && user.role === 'MENTOR') {
      await tx.helpRequest.updateMany({
        where: {
          mentorId: userId,
          status: { in: ['ASSIGNED', 'ANSWERED'] },
        },
        data: { reassignmentFlagged: true },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: isSuspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
        targetType: 'User',
        targetId: userId,
        metadata: { reason },
      },
    });

    return saved;
  });

  return { user: updated };
}

export async function reassignHelpRequest(adminId, requestId, mentorId) {
  const [request, mentor] = await Promise.all([
    prisma.helpRequest.findUnique({ where: { id: requestId } }),
    prisma.mentorProfile.findUnique({
      where: { userId: mentorId },
      include: { user: { select: { id: true, isSuspended: true } } },
    }),
  ]);

  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Help request not found');
  }
  if (!mentor || mentor.status !== 'APPROVED' || mentor.user.isSuspended) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Target mentor must be approved and active');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.helpRequest.update({
      where: { id: requestId },
      data: {
        mentorId,
        status: request.status === 'OPEN' ? 'ASSIGNED' : request.status,
        reassignmentFlagged: false,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: 'HELP_REQUEST_REASSIGNED',
        targetType: 'HelpRequest',
        targetId: requestId,
        metadata: { fromMentorId: request.mentorId, toMentorId: mentorId },
      },
    });

    return saved;
  });

  return { request: updated };
}

export async function listAuditLogs({ page = 1, limit = 30 } = {}) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      include: { actor: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.auditLog.count(),
  ]);
  return { items, page, limit, total };
}

export async function getAdminDashboard() {
  const [usersCount, pendingMentors, openRequests, flaggedRequests, pendingReassessments] =
    await Promise.all([
      prisma.user.count(),
      prisma.mentorProfile.count({ where: { status: 'PENDING' } }),
      prisma.helpRequest.count({ where: { status: 'OPEN' } }),
      prisma.helpRequest.count({ where: { reassignmentFlagged: true } }),
      prisma.reassessment.count({ where: { status: 'PENDING' } }),
    ]);

  return {
    usersCount,
    pendingMentors,
    openRequests,
    flaggedRequests,
    pendingReassessments,
  };
}

export async function listMentorApplications() {
  const items = await prisma.mentorApplication.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return { items };
}

export async function listReassessments() {
  const items = await prisma.reassessment.findMany({
    include: {
      mentor: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return { items };
}

export async function getRecordingForAdmin(adminId, recordingId) {
  const meta = await prisma.assessmentRecordingMetadata.findUnique({
    where: { id: recordingId },
  });
  if (!meta) {
    throw new AppError(404, 'NOT_FOUND', 'Recording not found');
  }

  const buffer = await readRecording(meta.storageKey);

  await prisma.auditLog.create({
    data: {
      actorId: adminId,
      action: 'RECORDING_ACCESSED',
      targetType: 'AssessmentRecordingMetadata',
      targetId: recordingId,
    },
  });

  return { meta, buffer };
}

export async function listLearners() {
  const rows = await prisma.learnerProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          isSuspended: true,
          inContest: true,
          inContestId: true,
          inContestName: true,
          createdAt: true,
        },
      },
    },
    orderBy: { user: { createdAt: 'desc' } },
  });

  return {
    items: rows.map((lp) => ({
      id: lp.user.id,
      name: lp.user.name,
      username: lp.user.username || null,
      email: lp.user.email,
      isSuspended: Boolean(lp.user.isSuspended),
      inContest: Boolean(lp.user.inContest),
      inContestId: lp.user.inContestId || null,
      inContestName: lp.user.inContestName || null,
      status: lp.user.isSuspended ? 'SUSPENDED' : 'ACTIVE',
      cfHandle: lp.cfHandle,
      cfVerified: lp.cfVerified,
      cfRating: lp.cfRating ?? null,
    })),
  };
}

export async function deleteUser(adminId, targetUserId) {
  if (adminId === targetUserId) {
    throw new AppError(400, 'VALIDATION_ERROR', 'You cannot delete your own admin account');
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, email: true },
  });
  if (!target) {
    throw new AppError(404, 'NOT_FOUND', 'User not found');
  }
  if (target.role === 'ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'Admin accounts cannot be deleted');
  }

  await prisma.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: 'USER_DELETED',
        targetType: 'User',
        targetId: targetUserId,
        metadata: { email: target.email, role: target.role },
      },
    });
    await tx.user.delete({ where: { id: targetUserId } });
  });

  return { ok: true };
}

export async function updateAssessmentPassingScore(adminId, assessmentId, passingScore) {
  const existing = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, title: true },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Assessment not found');
  }

  const updated = await prisma.assessment.update({
    where: { id: assessmentId },
    data: { passingScore },
    select: {
      id: true,
      title: true,
      passingScore: true,
      timeLimitMinutes: true,
      isActive: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: adminId,
      action: 'ASSESSMENT_PASSING_SCORE_UPDATED',
      targetType: 'Assessment',
      targetId: assessmentId,
      metadata: { passingScore },
    },
  });

  return { assessment: updated };
}

export async function listAssessmentResults() {
  const [attempts, assessments] = await Promise.all([
    prisma.assessmentAttempt.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        assessment: { select: { id: true, title: true, passingScore: true } },
      },
      orderBy: { startedAt: 'desc' },
      take: 50,
    }),
    prisma.assessment.findMany({
      select: {
        id: true,
        title: true,
        passingScore: true,
        timeLimitMinutes: true,
        isActive: true,
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    assessments,
    items: attempts.map((a) => {
      const result =
        a.status === 'IN_PROGRESS'
          ? 'IN_PROGRESS'
          : a.passed === true
          ? 'PASSED'
          : a.passed === false
          ? 'FAILED'
          : a.status;

      return {
        id: a.id,
        learnerName: a.user.name,
        learnerEmail: a.user.email,
        assessmentId: a.assessment.id,
        assessmentTitle: a.assessment.title,
        passingScore: a.assessment.passingScore,
        score: a.score,
        passed: a.passed,
        status: a.status,
        result,
        submittedAt: a.submittedAt,
      };
    }),
  };
}
