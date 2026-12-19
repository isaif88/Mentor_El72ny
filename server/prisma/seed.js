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

  if (
    process.env.NODE_ENV === 'production' &&
    (adminPassword === 'change-me-admin-password' || adminPassword.length < 12)
  ) {
    throw new Error(
      'In production, ADMIN_PASSWORD must be at least 12 characters and not the default placeholder'
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: 'ADMIN',
      isSuspended: false,
      emailVerified: true,
    },
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: 'ADMIN',
      emailVerified: true,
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

  const existingAssessment = await prisma.assessment.findFirst({
    where: { title: 'BATU ICPC Mentor Qualification Exam' },
    select: { id: true },
  });

  if (!existingAssessment) {
    await prisma.assessment.create({
      data: {
        title: 'BATU ICPC Mentor Qualification Exam',
        description:
          'Covers algorithms, data structures, complexity analysis, and spoiler-free mentoring scenarios.',
        timeLimitMinutes: 30,
        passingScore: 60,
        proctoringPolicy: 'REQUIRED',
        isActive: true,
        questions: {
          create: [
            {
              category: 'Algorithms',
              prompt: 'What is the time complexity of binary search on a sorted array of size n?',
              options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
              correctAnswer: 'O(log n)',
              points: 20,
              isObjective: true,
            },
            {
              category: 'Data Structures',
              prompt: 'Which data structure supports both union and find operations in near-constant amortized time O(alpha(n))?',
              options: ['Segment Tree', 'Disjoint Set Union (DSU)', 'Min-Heap', 'Trie'],
              correctAnswer: 'Disjoint Set Union (DSU)',
              points: 20,
              isObjective: true,
            },
            {
              category: 'Code Review',
              prompt: 'A learner multiplies two 10^9 integers inside a 32-bit int variable in C++ and gets Wrong Answer. What is the root cause?',
              options: ['Array out of bounds', 'Signed 32-bit integer overflow', 'Infinite recursion', 'Floating-point precision loss'],
              correctAnswer: 'Signed 32-bit integer overflow',
              points: 20,
              isObjective: true,
            },
            {
              category: 'Graphs',
              prompt: 'Which algorithm finds shortest paths from a single source in a graph with non-negative edge weights in O((V + E) log V)?',
              options: ['BFS', 'Dijkstra with priority queue', 'Floyd-Warshall', 'Kruskal'],
              correctAnswer: 'Dijkstra with priority queue',
              points: 20,
              isObjective: true,
            },
            {
              category: 'Mentorship',
              prompt: 'In the MentorLoop Hint Ladder, what should a Level 1 (Nudge) hint provide?',
              options: [
                'The complete accepted C++ code',
                'A gentle question or observation about where to look without spoilers',
                'The full step-by-step DP transition formula',
                'A link to the official editorial',
              ],
              correctAnswer: 'A gentle question or observation about where to look without spoilers',
              points: 20,
              isObjective: true,
            },
          ],
        },
      },
    });
  }

  console.log(
    `Seeded ADMIN (${adminEmail}), ${CODEFORCES_TOPICS.length} topics, ${prereqRows.length} prerequisites, ${resourceRows.length} resources, default contestMode setting, and mentor assessment.`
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
