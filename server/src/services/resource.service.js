import { prisma } from '../utils/prisma.js';

export async function listResources({ topicId }) {
  const where = topicId ? { topicId } : {};

  const rows = await prisma.resource.findMany({
    where,
    include: {
      topic: { select: { name: true } },
    },
    orderBy: [{ topic: { name: 'asc' } }, { title: 'asc' }],
  });

  const items = rows.map((r) => ({
    id: r.id,
    topicId: r.topicId,
    topicName: r.topic.name,
    title: r.title,
    url: r.url,
  }));

  return { items };
}
