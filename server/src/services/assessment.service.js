import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';
import { signJwt } from '../utils/jwt.js';
import { getMe } from './auth.service.js';
import { saveRecording } from './storage/recordingStorage.js';
import { createAndEmitNotification } from './notification.service.js';

export function gradeObjectiveAnswers(questions, submittedAnswers, passingScore) {
  const answerMap = new Map(submittedAnswers.map((a) => [a.questionId, a.answer]));
  let totalPoints = 0;
  let earnedPoints = 0;
  const graded = [];

  for (const q of questions) {
    totalPoints += q.points;
    const rawAns = answerMap.get(q.id) ?? '';
    let isCorrect = null;
    let pts = 0;

    if (q.isObjective && q.correctAnswer !== null && q.correctAnswer !== undefined) {
      isCorrect =
        rawAns.trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
      pts = isCorrect ? q.points : 0;
      earnedPoints += pts;
    }

    graded.push({
      questionId: q.id,
      answer: rawAns,
      isCorrect,
      points: pts,
    });
  }

  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = score >= passingScore;

  return { score, passed, graded };
}

export async function applyForMentor(userId, { motivation }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { learnerProfile: true },
  });

  if (!user || user.role !== 'LEARNER') {
    throw new AppError(403, 'FORBIDDEN', 'Only learners can apply to become a mentor');
  }

  if (!user.learnerProfile?.cfVerified) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Verify your Codeforces handle before applying to become a mentor'
    );
  }

  const existingPending = await prisma.mentorApplication.findFirst({
    where: {
      userId,
      status: { in: ['PENDING', 'ASSESSMENT_PASSED'] },
    },
  });
  if (existingPending) {
    throw new AppError(409, 'CONFLICT', 'You already have an active mentor application');
  }

  const application = await prisma.mentorApplication.create({
    data: {
      userId,
      status: 'PENDING',
      motivation,
      cfHandle: user.learnerProfile.cfHandle,
    },
  });

  return { application };
}

export async function listActiveAssessments() {
  const items = await prisma.assessment.findMany({
    where: { isActive: true },
    select: {
      id: true,
      title: true,
      description: true,
      timeLimitMinutes: true,
      passingScore: true,
      proctoringPolicy: true,
      _count: { select: { questions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return { items };
}

export async function startAssessment(userId, assessmentId, { proctoringConsent }) {
  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      questions: {
        select: {
          id: true,
          category: true,
          prompt: true,
          options: true,
          points: true,
          isObjective: true,
        },
      },
    },
  });

  if (!assessment || !assessment.isActive) {
    throw new AppError(404, 'NOT_FOUND', 'Assessment not found');
  }

  if (assessment.proctoringPolicy === 'REQUIRED' && !proctoringConsent) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Explicit proctoring consent is required before starting this assessment'
    );
  }

  const attempt = await prisma.assessmentAttempt.create({
    data: {
      assessmentId,
      userId,
      status: 'IN_PROGRESS',
      proctoringConsent,
    },
  });

  return {
    attempt,
    assessment: {
      id: assessment.id,
      title: assessment.title,
      timeLimitMinutes: assessment.timeLimitMinutes,
      passingScore: assessment.passingScore,
      proctoringPolicy: assessment.proctoringPolicy,
      questions: assessment.questions,
    },
  };
}

export async function submitAssessment(userId, attemptId, { answers }) {
  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { id: attemptId },
    include: {
      assessment: {
        include: { questions: true },
      },
    },
  });

  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Assessment attempt not found');
  }
  if (attempt.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this assessment attempt');
  }
  if (attempt.status !== 'IN_PROGRESS') {
    throw new AppError(409, 'CONFLICT', 'Assessment attempt has already been submitted');
  }

  const { score, passed, graded } = gradeObjectiveAnswers(
    attempt.assessment.questions,
    answers,
    attempt.assessment.passingScore
  );

  const updatedAttempt = await prisma.$transaction(async (tx) => {
    await tx.assessmentAnswer.createMany({
      data: graded.map((g) => ({
        attemptId,
        questionId: g.questionId,
        answer: g.answer,
        isCorrect: g.isCorrect,
        points: g.points,
      })),
    });

    const savedAttempt = await tx.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'GRADED',
        score,
        passed,
        submittedAt: new Date(),
      },
    });

    const currentUser = await tx.user.findUnique({
      where: { id: userId },
      include: { learnerProfile: true },
    });

    const pendingApp = await tx.mentorApplication.findFirst({
      where: { userId, status: { in: ['PENDING', 'ASSESSMENT_FAILED'] } },
      orderBy: { createdAt: 'desc' },
    });

    if (passed) {
      if (pendingApp) {
        await tx.mentorApplication.update({
          where: { id: pendingApp.id },
          data: { status: 'APPROVED', attemptId },
        });
      }

      if (currentUser && currentUser.role === 'LEARNER') {
        await tx.user.update({
          where: { id: userId },
          data: { role: 'MENTOR', tokenVersion: { increment: 1 } },
        });

        const cfHandle = pendingApp?.cfHandle || currentUser.learnerProfile?.cfHandle || null;
        const cfVerified = Boolean(cfHandle && (pendingApp?.cfHandle || currentUser.learnerProfile?.cfVerified));
        const cfRating = currentUser.learnerProfile?.cfRating ?? null;

        await tx.mentorProfile.upsert({
          where: { userId },
          create: {
            userId,
            status: 'APPROVED',
            cfHandle,
            cfVerified,
            cfRating,
          },
          update: {
            status: 'APPROVED',
            ...(cfHandle ? { cfHandle, cfVerified } : {}),
            ...(cfRating !== null ? { cfRating } : {}),
          },
        });

        await tx.roleTransitionHistory.create({
          data: {
            userId,
            fromRole: 'LEARNER',
            toRole: 'MENTOR',
            reason: 'Passed mentor qualification assessment',
          },
        });

        await tx.notification.create({
          data: {
            userId,
            type: 'ROLE_PROMOTED',
            message: 'Congratulations! You passed the mentor assessment and your account is now an approved Mentor.',
          },
        });
      }
    } else if (pendingApp) {
      await tx.mentorApplication.update({
        where: { id: pendingApp.id },
        data: { status: 'ASSESSMENT_FAILED', attemptId },
      });
    }

    return savedAttempt;
  });

  if (passed) {
    const me = await getMe(userId);
    const freshUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tokenVersion: true },
    });
    const token = signJwt(freshUser || { id: userId, tokenVersion: 0 });
    return {
      attempt: updatedAttempt,
      upgradedToMentor: me.user.role === 'MENTOR',
      user: me.user,
      profile: me.profile,
      token,
    };
  }

  return { attempt: updatedAttempt, upgradedToMentor: false };
}

export async function getAttemptResult(userId, role, attemptId) {
  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { id: attemptId },
    include: {
      assessment: { select: { id: true, title: true, passingScore: true } },
      answers: true,
      recordings: true,
    },
  });

  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Assessment attempt not found');
  }
  if (role !== 'ADMIN' && attempt.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this attempt');
  }

  return { attempt };
}

export async function uploadAttemptRecording(userId, attemptId, { kind, mimeType, dataBase64 }) {
  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { id: attemptId },
    select: { id: true, userId: true, proctoringConsent: true },
  });

  if (!attempt) {
    throw new AppError(404, 'NOT_FOUND', 'Assessment attempt not found');
  }
  if (attempt.userId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this assessment attempt');
  }
  if (!attempt.proctoringConsent) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'Recording is blocked because proctoring consent was not granted'
    );
  }

  const { storageKey, sizeBytes } = await saveRecording({ mimeType, dataBase64 });

  const recording = await prisma.assessmentRecordingMetadata.create({
    data: {
      attemptId,
      kind,
      storageKey,
      mimeType,
      sizeBytes,
      uploadStatus: 'UPLOADED',
    },
  });

  return { recording };
}

export async function createAssessment(data) {
  const assessment = await prisma.assessment.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      timeLimitMinutes: data.timeLimitMinutes,
      passingScore: data.passingScore,
      proctoringPolicy: data.proctoringPolicy,
      questions: {
        create: data.questions,
      },
    },
    include: { questions: true },
  });

  return { assessment };
}

export async function approveMentorApplication(adminId, applicationId, reviewNote) {
  const appRecord = await prisma.mentorApplication.findUnique({
    where: { id: applicationId },
    include: { user: { select: { id: true, role: true } } },
  });

  if (!appRecord) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor application not found');
  }
  if (appRecord.status !== 'ASSESSMENT_PASSED' && appRecord.status !== 'PENDING') {
    throw new AppError(409, 'CONFLICT', 'Application is not eligible for approval');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const savedApp = await tx.mentorApplication.update({
      where: { id: applicationId },
      data: {
        status: 'APPROVED',
        reviewedById: adminId,
        reviewNote: reviewNote ?? null,
      },
    });

    if (appRecord.user.role !== 'MENTOR') {
      await tx.user.update({
        where: { id: appRecord.userId },
        data: { role: 'MENTOR' },
      });
      await tx.roleTransitionHistory.create({
        data: {
          userId: appRecord.userId,
          fromRole: appRecord.user.role,
          toRole: 'MENTOR',
          reason: 'Mentor application approved by admin',
        },
      });
    }

    await tx.mentorProfile.upsert({
      where: { userId: appRecord.userId },
      create: {
        userId: appRecord.userId,
        status: 'APPROVED',
        cfHandle: appRecord.cfHandle,
        cfVerified: Boolean(appRecord.cfHandle),
      },
      update: {
        status: 'APPROVED',
        cfHandle: appRecord.cfHandle,
        cfVerified: Boolean(appRecord.cfHandle),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: adminId,
        action: 'MENTOR_APPLICATION_APPROVED',
        targetType: 'MentorApplication',
        targetId: applicationId,
        metadata: { userId: appRecord.userId },
      },
    });

    return savedApp;
  });

  await createAndEmitNotification(appRecord.userId, {
    type: 'MENTOR_APPROVED',
    message: 'Your mentor application was approved! Your role is now MENTOR.',
  });

  return { application: updated };
}
