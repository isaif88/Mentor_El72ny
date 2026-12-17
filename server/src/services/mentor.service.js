import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/AppError.js';

function formatMentorProfile(mentorProfile) {
  const { topics, ...rest } = mentorProfile;
  return {
    ...rest,
    topics: topics.map((mt) => mt.topic),
  };
}

export async function getMyMentorProfile(userId) {
  const profile = await prisma.mentorProfile.findUnique({
    where: { userId },
    include: {
      topics: {
        include: {
          topic: { select: { id: true, name: true } },
        },
        orderBy: { topic: { name: 'asc' } },
      },
    },
  });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor profile not found');
  }

  return formatMentorProfile(profile);
}

export async function updateMyTopics(userId, topicIds) {
  const profile = await prisma.mentorProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    throw new AppError(404, 'NOT_FOUND', 'Mentor profile not found');
  }

  const uniqueTopicIds = [...new Set(topicIds)];

  if (uniqueTopicIds.length > 0) {
    const existingTopics = await prisma.topic.findMany({
      where: { id: { in: uniqueTopicIds } },
      select: { id: true },
    });
    if (existingTopics.length !== uniqueTopicIds.length) {
      throw new AppError(400, 'VALIDATION_ERROR', 'One or more topicIds are invalid');
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.mentorTopic.deleteMany({
      where: { mentorProfileId: profile.id },
    });

    if (uniqueTopicIds.length > 0) {
      await tx.mentorTopic.createMany({
        data: uniqueTopicIds.map((topicId) => ({
          mentorProfileId: profile.id,
          topicId,
        })),
      });
    }
  });

  return getMyMentorProfile(userId);
}
