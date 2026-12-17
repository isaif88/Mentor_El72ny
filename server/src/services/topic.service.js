import { prisma } from '../utils/prisma.js';

export async function listTopics() {
  const items = await prisma.topic.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
  return { items };
}
