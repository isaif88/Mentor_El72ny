import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CODEFORCES_TOPICS = [
  'implementation',
  'math',
  'greedy',
  'dp',
  'data structures',
  'brute force',
  'constructive algorithms',
  'graphs',
  'sortings',
  'binary search',
  'dfs and similar',
  'trees',
  'strings',
  'number theory',
  'combinatorics',
  'two pointers',
  'shortest paths',
  'dsu',
  'bitmasks',
  'geometry',
];

const PREREQUISITE_PAIRS = [
  ['shortest paths', 'graphs'],
  ['graphs', 'dfs and similar'],
  ['trees', 'dfs and similar'],
  ['binary search', 'sortings'],
  ['number theory', 'math'],
];

const TOPIC_RESOURCES = [
  ['dp', 'CP-Algorithms: Dynamic Programming', 'https://cp-algorithms.com/dynamic_programming/intro-to-dp.html'],
  ['dp', 'USACO Guide: Introduction to DP', 'https://usaco.guide/gold/intro-dp'],
  ['graphs', 'CP-Algorithms: Graph Representation & Traversal', 'https://cp-algorithms.com/graph/breadth-first-search.html'],
  ['dfs and similar', 'CP-Algorithms: Depth First Search', 'https://cp-algorithms.com/graph/depth-first-search.html'],
  ['binary search', 'Codeforces EDU: Binary Search', 'https://codeforces.com/edu/course/2/lesson/6'],
  ['two pointers', 'Codeforces EDU: Two Pointers Method', 'https://codeforces.com/edu/course/2/lesson/9'],
  ['dsu', 'Codeforces EDU: Disjoint Sets Union', 'https://codeforces.com/edu/course/2/lesson/7'],
  ['shortest paths', 'CP-Algorithms: Dijkstra Algorithm', 'https://cp-algorithms.com/graph/dijkstra.html'],
  ['number theory', 'CP-Algorithms: Euclidean Algorithm & Primes', 'https://cp-algorithms.com/algebra/euclid-algorithm.html'],
  ['data structures', 'Codeforces EDU: Segment Tree', 'https://codeforces.com/edu/course/2/lesson/4'],
  ['trees', 'USACO Guide: Introduction to Tree Algorithms', 'https://usaco.guide/silver/intro-tree'],
  ['bitmasks', 'CP-Algorithms: Bit Manipulation', 'https://cp-algorithms.com/algebra/bit-manipulation.html'],
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'MentorLoop Admin';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: 'ADMIN',
      isSuspended: false,
    },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const topicMap = new Map();
  for (const name of CODEFORCES_TOPICS) {
    const topic = await prisma.topic.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    topicMap.set(name, topic.id);
  }

  const prereqRows = PREREQUISITE_PAIRS.map(([topicName, prereqName]) => ({
    topicId: topicMap.get(topicName),
    prerequisiteTopicId: topicMap.get(prereqName),
  })).filter((row) => row.topicId && row.prerequisiteTopicId);

  if (prereqRows.length > 0) {
    await prisma.topicPrerequisite.createMany({
      data: prereqRows,
      skipDuplicates: true,
    });
  }

  await prisma.appSetting.upsert({
    where: { key: 'contestMode' },
    update: {},
    create: {
      key: 'contestMode',
      value: 'false',
    },
  });

  const resourceRows = TOPIC_RESOURCES.map(([topicName, title, url]) => ({
    topicId: topicMap.get(topicName),
    title,
    url,
  })).filter((row) => row.topicId);

  if (resourceRows.length > 0) {
    await prisma.resource.createMany({
      data: resourceRows,
      skipDuplicates: true,
    });
  }

  console.log(
    `Seeded ADMIN (${adminEmail}), ${CODEFORCES_TOPICS.length} topics, ${prereqRows.length} prerequisites, ${resourceRows.length} resources, and default contestMode setting.`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
