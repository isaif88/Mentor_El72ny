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

  const mentorQuestions = [
    {
      category: 'Complexity Analysis',
      prompt: 'With n <= 2 * 10^5 and a 1-second time limit on Codeforces, which worst-case time complexity is generally too slow and risks TLE?',
      options: ['O(n)', 'O(n log n)', 'O(n sqrt(n))', 'O(n^2)'],
      correctAnswer: 'O(n^2)',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Dynamic Programming',
      prompt: 'In the 0/1 Knapsack problem with capacity W and n items, why do we iterate capacity w backwards from W down to weight[i] in a 1D DP array?',
      options: [
        'To reduce space complexity from O(W) to O(1)',
        'To ensure each item is used at most once instead of multiple times',
        'To make the time complexity O(n log W)',
        'Because items must be sorted by value first',
      ],
      correctAnswer: 'To ensure each item is used at most once instead of multiple times',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Graphs',
      prompt: 'Which algorithm finds the shortest path in an unweighted graph in O(V + E) time?',
      options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Bellman-Ford', 'Floyd-Warshall'],
      correctAnswer: 'Breadth-First Search (BFS)',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Number Theory',
      prompt: 'If p is a prime number and gcd(a, p) = 1, what is the modular inverse of a modulo p according to Fermat\'s Little Theorem?',
      options: ['a^(p-1) mod p', 'a^(p-2) mod p', 'a^(p+1) mod p', '(p - a) mod p'],
      correctAnswer: 'a^(p-2) mod p',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Data Structures',
      prompt: 'A learner needs to answer 10^5 range sum queries and perform 10^5 point updates on an array of size 10^5. Which structure is best suited?',
      options: ['Prefix Sum Array only', 'Fenwick Tree (BIT) or Segment Tree', 'Linked List', 'Bubble Sort'],
      correctAnswer: 'Fenwick Tree (BIT) or Segment Tree',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Binary Search',
      prompt: 'When applying Binary Search on the Answer to find the minimum feasible value X, what property must the check(X) predicate satisfy?',
      options: [
        'It must be strictly alternating',
        'It must be monotonic (e.g., false, false, ..., true, true)',
        'X must be a prime number',
        'The input array must already be sorted in descending order',
      ],
      correctAnswer: 'It must be monotonic (e.g., false, false, ..., true, true)',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Debugging & C++',
      prompt: 'A learner gets Wrong Answer on test 2 when using std::unordered_map<long long, int> on Codeforces. What is a common hidden cause?',
      options: [
        'unordered_map only accepts string keys',
        'Anti-hash collision tests causing O(n) per lookup and TLE/WA',
        'unordered_map sorts keys in reverse order',
        'unordered_map cannot store negative integers',
      ],
      correctAnswer: 'Anti-hash collision tests causing O(n) per lookup and TLE/WA',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Greedy',
      prompt: 'In the classic Activity Selection problem (maximum non-overlapping intervals), how should intervals be sorted for an optimal greedy choice?',
      options: [
        'By start time ascending',
        'By duration ascending',
        'By end time ascending',
        'By start time descending',
      ],
      correctAnswer: 'By end time ascending',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Mentorship Pedagogy',
      prompt: 'A learner submits code with an off-by-one bug in binary search and asks for a Level 1 (Nudge) hint. What is the best mentor response?',
      options: [
        'Paste your own Accepted solution directly',
        'Ask the learner to trace their loop termination condition on a 2-element array',
        'Tell them to skip the problem and try an easier one',
        'Share a link to someone else\'s submission',
      ],
      correctAnswer: 'Ask the learner to trace their loop termination condition on a 2-element array',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Contest Integrity',
      prompt: 'A learner messages you asking for help on a problem from a live Codeforces round that is currently running. What should you do?',
      options: [
        'Send them Level 3 approach hints privately',
        'Decline to help until the live contest ends to preserve fair play',
        'Write only the pseudocode for them',
        'Debug their code without telling them the verdict',
      ],
      correctAnswer: 'Decline to help until the live contest ends to preserve fair play',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Two Pointers & Sliding Window',
      prompt: 'Given an array of n positive integers and a target sum S, what is the optimal time complexity to find the shortest contiguous subarray with sum >= S?',
      options: ['O(n^2)', 'O(n log n)', 'O(n)', 'O(n sqrt(n))'],
      correctAnswer: 'O(n)',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Graphs & DSU',
      prompt: 'With path compression and union by rank/size, what is the amortized time complexity per operation of a Disjoint Set Union (DSU) over n elements?',
      options: ['O(log n)', 'O(alpha(n)) (nearly constant)', 'O(sqrt(n))', 'O(n)'],
      correctAnswer: 'O(alpha(n)) (nearly constant)',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Integer Overflow',
      prompt: 'In C++, a and b are 32-bit `int` variables around 10^9. Why does `long long x = a * b;` still overflow?',
      options: [
        'long long can only hold up to 10^9',
        'Multiplication happens in 32-bit int before being promoted to long long',
        'C++ forbids multiplying two ints into a long long',
        'It only overflows when a == b',
      ],
      correctAnswer: 'Multiplication happens in 32-bit int before being promoted to long long',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Bit Manipulation',
      prompt: 'For a positive integer x, what does the expression `x & (x - 1)` compute?',
      options: [
        'Multiplies x by 2',
        'Clears the lowest set bit (rightmost 1-bit) of x',
        'Sets all bits of x to 1',
        'Extracts the highest set bit of x',
      ],
      correctAnswer: 'Clears the lowest set bit (rightmost 1-bit) of x',
      points: 10,
      isObjective: true,
    },
    {
      category: 'Code Review & Mentoring',
      prompt: 'When reviewing a learner\'s Time Limit Exceeded (TLE) submission, what is the most helpful first step?',
      options: [
        'Rewrite the entire solution cleanly and send it back',
        'Identify the bottleneck loop/complexity against the input constraints and nudge them toward a faster approach',
        'Tell them only to add fast I/O without checking complexity',
        'Ask them to resubmit the same code in Python',
      ],
      correctAnswer: 'Identify the bottleneck loop/complexity against the input constraints and nudge them toward a faster approach',
      points: 10,
      isObjective: true,
    },
  ];

  const existingAssessment = await prisma.assessment.findFirst({
    where: { title: 'BATU ICPC Mentor Qualification Exam' },
    include: {
      _count: { select: { questions: true, attempts: true } },
      questions: { select: { prompt: true } },
    },
  });

  const assessmentDescription =
    '15-question exam covering complexity analysis, DP, graphs, DSU, number theory, data structures, two pointers, bit manipulation, debugging, and spoiler-free mentoring.';

  if (!existingAssessment) {
    await prisma.assessment.create({
      data: {
        title: 'BATU ICPC Mentor Qualification Exam',
        description: assessmentDescription,
        timeLimitMinutes: 40,
        passingScore: 70,
        proctoringPolicy: 'REQUIRED',
        isActive: true,
        questions: {
          create: mentorQuestions,
        },
      },
    });
  } else if (existingAssessment._count.attempts === 0) {
    await prisma.assessmentQuestion.deleteMany({
      where: { assessmentId: existingAssessment.id },
    });
    await prisma.assessment.update({
      where: { id: existingAssessment.id },
      data: {
        timeLimitMinutes: 40,
        passingScore: 70,
        description: assessmentDescription,
        questions: { create: mentorQuestions },
      },
    });
  } else {
    const existingPrompts = new Set(existingAssessment.questions.map((q) => q.prompt));
    const missingQuestions = mentorQuestions.filter((q) => !existingPrompts.has(q.prompt));
    await prisma.assessment.update({
      where: { id: existingAssessment.id },
      data: {
        timeLimitMinutes: 40,
        passingScore: 70,
        description: assessmentDescription,
        ...(missingQuestions.length > 0 ? { questions: { create: missingQuestions } } : {}),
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
