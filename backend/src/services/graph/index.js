import { prisma } from '../../utils/prisma.js';

/**
 * Graph repository interface backed by PostgreSQL.
 * Optional Memgraph integration can be plugged in here when MEMGRAPH_URL is set,
 * while PostgreSQL remains the guaranteed primary fallback.
 */
export async function getTopicGraph() {
  const [topics, prerequisites] = await Promise.all([
    prisma.topic.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.topicPrerequisite.findMany({
      select: { topicId: true, prerequisiteTopicId: true },
    }),
  ]);

  return { topics, prerequisites };
}

/**
 * Detects whether adding edges creates a directed cycle (prerequisiteTopicId -> topicId).
 */
export function hasCycle(topicIds, edges) {
  const adj = new Map(topicIds.map((id) => [id, []]));
  for (const { topicId, prerequisiteTopicId } of edges) {
    if (!adj.has(prerequisiteTopicId)) adj.set(prerequisiteTopicId, []);
    adj.get(prerequisiteTopicId).push(topicId);
  }

  const state = new Map(); // 0=unvisited, 1=visiting, 2=visited
  function dfs(node) {
    state.set(node, 1);
    for (const next of adj.get(node) ?? []) {
      const s = state.get(next) ?? 0;
      if (s === 1) return true;
      if (s === 0 && dfs(next)) return true;
    }
    state.set(node, 2);
    return false;
  }

  for (const id of adj.keys()) {
    if ((state.get(id) ?? 0) === 0 && dfs(id)) {
      return true;
    }
  }
  return false;
}

/**
 * Kahn's topological sort ordered alphabetically when multiple topics are unlocked.
 */
export function topologicalSort(topics, edges) {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const inDegree = new Map(topics.map((t) => [t.id, 0]));
  const adj = new Map(topics.map((t) => [t.id, []]));

  for (const { topicId, prerequisiteTopicId } of edges) {
    if (!byId.has(topicId) || !byId.has(prerequisiteTopicId)) continue;
    adj.get(prerequisiteTopicId).push(topicId);
    inDegree.set(topicId, (inDegree.get(topicId) ?? 0) + 1);
  }

  const queue = topics
    .filter((t) => (inDegree.get(t.id) ?? 0) === 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  const ordered = [];
  while (queue.length > 0) {
    const current = queue.shift();
    ordered.push(current);

    for (const nextId of adj.get(current.id) ?? []) {
      const nextDeg = (inDegree.get(nextId) ?? 0) - 1;
      inDegree.set(nextId, nextDeg);
      if (nextDeg === 0) {
        queue.push(byId.get(nextId));
        queue.sort((a, b) => a.name.localeCompare(b.name));
      }
    }
  }

  return ordered;
}

export function recommendNextTopics(topics, edges, topicScores, masteryThreshold = 70) {
  const scoreByTopicId = new Map(topicScores.map((s) => [s.topicId, s]));
  const prereqsByTopicId = new Map(topics.map((t) => [t.id, []]));
  for (const { topicId, prerequisiteTopicId } of edges) {
    if (prereqsByTopicId.has(topicId)) {
      prereqsByTopicId.get(topicId).push(prerequisiteTopicId);
    }
  }

  const ordered = topologicalSort(topics, edges);
  return ordered.map((topic) => {
    const scoreRow = scoreByTopicId.get(topic.id);
    const score = scoreRow?.score ?? 0;
    const attempts = (scoreRow?.solvedCount ?? 0) + (scoreRow?.failedCount ?? 0);
    const prereqIds = prereqsByTopicId.get(topic.id) ?? [];
    const prerequisitesMet = prereqIds.every((pid) => {
      const pScore = scoreByTopicId.get(pid);
      return pScore && pScore.score >= masteryThreshold;
    });
    const mastered = attempts >= 3 && score >= masteryThreshold;

    return {
      topicId: topic.id,
      name: topic.name,
      score,
      attempts,
      prerequisitesMet,
      mastered,
      recommended: prerequisitesMet && !mastered,
    };
  });
}
