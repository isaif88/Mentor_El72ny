import { readFile } from 'node:fs/promises';
import { AppError } from '../../utils/AppError.js';

const CF_API_BASE = 'https://codeforces.com/api';
const USER_CACHE_TTL_MS = 10 * 60 * 1000;
const SUBMISSIONS_CACHE_TTL_MS = 5 * 60 * 1000;
const PROBLEM_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FIXTURES_DIR = new URL('../../../data/fixtures/', import.meta.url);
export const CF_MIN_INTERVAL_MS = 2000;

let problemCache = {
  expiresAt: 0,
  byKey: new Map(),
};

// Cache for user info and submissions: key -> { expiresAt, value }
const userCache = new Map();

let lastRequestAt = 0;
let throttleChain = Promise.resolve();

export function resetCfStateForTest() {
  lastRequestAt = 0;
  throttleChain = Promise.resolve();
  problemCache = { expiresAt: 0, byKey: new Map() };
  userCache.clear();
}

// Demo backup: CF_USE_FIXTURES=true reads JSON files instead of calling Codeforces.
const useFixtures = () => process.env.CF_USE_FIXTURES === 'true';

async function readFixture(name) {
  return JSON.parse(await readFile(new URL(name, FIXTURES_DIR), 'utf8'));
}

async function fixtureForHandle(name, handle) {
  const data = await readFixture(name);
  const key = String(handle).trim().toLowerCase();
  if (!Object.hasOwn(data, key)) {
    throw new AppError(404, 'NOT_FOUND', `Codeforces user '${handle}' not found`);
  }
  return data[key];
}

// fresh = true skips the cached value (verification needs the newest data).
async function cached(key, ttlMs, load, fresh = false) {
  const hit = userCache.get(key);
  if (!fresh && hit && hit.expiresAt > Date.now()) return hit.value;
  const value = await load();
  userCache.set(key, { expiresAt: Date.now() + ttlMs, value });
  return value;
}

function scheduleCfRequest(fn) {
  const run = throttleChain.then(async () => {
    const now = Date.now();
    const waitMs = Math.max(0, lastRequestAt + CF_MIN_INTERVAL_MS - now);
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastRequestAt = Date.now();
    return fn();
  });
  throttleChain = run.catch(() => {});
  return run;
}

// One retry when Codeforces is unavailable. "Not found" is not retried.
async function fetchCf(path) {
  try {
    return await fetchCfOnce(path);
  } catch (err) {
    if (err.code !== 'CF_UNAVAILABLE') throw err;
    return fetchCfOnce(path);
  }
}

async function fetchCfOnce(path) {
  return scheduleCfRequest(async () => {
    let response;
    try {
      response = await fetch(`${CF_API_BASE}${path}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
    } catch (err) {
      throw new AppError(503, 'CF_UNAVAILABLE', 'Unable to reach Codeforces API', {
        cause: err.message,
      });
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new AppError(503, 'CF_UNAVAILABLE', 'Invalid response from Codeforces API');
    }

    if (!response.ok || data.status !== 'OK') {
      const comment = data?.comment || `HTTP ${response.status}`;
      if (comment.toLowerCase().includes('not found')) {
        throw new AppError(404, 'NOT_FOUND', `Codeforces resource not found: ${comment}`);
      }
      throw new AppError(503, 'CF_UNAVAILABLE', `Codeforces API error: ${comment}`);
    }

    return data.result;
  });
}

export async function getUserInfo(handle) {
  const clean = String(handle).trim();
  const user = useFixtures()
    ? await fixtureForHandle('users.json', clean)
    : await cached(`user:${clean.toLowerCase()}`, USER_CACHE_TTL_MS, async () => {
        const users = await fetchCf(`/user.info?handles=${encodeURIComponent(clean)}`);
        if (!users?.[0]) {
          throw new AppError(404, 'NOT_FOUND', `Codeforces user '${handle}' not found`);
        }
        return users[0];
      });

  return {
    handle: user.handle,
    rating: user.rating ?? null,
    rank: user.rank ?? null,
    maxRating: user.maxRating ?? null,
    maxRank: user.maxRank ?? null,
  };
}

export async function getUserSubmissions(handle, count = 20, { fresh = false } = {}) {
  const clean = String(handle).trim();
  if (useFixtures()) {
    return (await fixtureForHandle('submissions.json', clean)).slice(0, count);
  }

  return cached(
    `submissions:${clean.toLowerCase()}:${count}`,
    SUBMISSIONS_CACHE_TTL_MS,
    async () => {
      const path = `/user.status?handle=${encodeURIComponent(clean)}&from=1&count=${count}`;
      const submissions = await fetchCf(path);
      return Array.isArray(submissions) ? submissions : [];
    },
    fresh
  );
}

async function getProblemMap() {
  const now = Date.now();
  if (problemCache.expiresAt > now && problemCache.byKey.size > 0) {
    return problemCache.byKey;
  }

  const result = useFixtures()
    ? { problems: await readFixture('problems.json') }
    : await fetchCf('/problemset.problems');
  const map = new Map();
  for (const p of result?.problems ?? []) {
    const key = `${p.contestId}:${String(p.index).toUpperCase()}`;
    map.set(key, p);
  }

  problemCache = {
    expiresAt: now + PROBLEM_CACHE_TTL_MS,
    byKey: map,
  };

  return map;
}

// All problems of the problemset (for the learning path).
export async function getProblemset() {
  const problems = [...(await getProblemMap()).values()];
  return problems
    .filter((p) => p.contestId !== undefined)
    .map((p) => ({
      contestId: p.contestId,
      index: p.index,
      name: p.name,
      tags: p.tags ?? [],
      rating: p.rating ?? null,
      url: `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`,
    }));
}

export async function getContestList() {
  if (useFixtures()) {
    return [];
  }

  return cached('contest:list', PROBLEM_CACHE_TTL_MS, async () => {
    const contests = await fetchCf('/contest.list?gym=false');
    if (!Array.isArray(contests)) return [];

    return contests.slice(0, 60).map((c) => {
      const phase = c.phase === 'BEFORE' ? 'upcoming' : c.phase === 'CODING' ? 'live' : 'finished';
      const hours = Math.floor((c.durationSeconds || 0) / 3600);
      const mins = Math.floor(((c.durationSeconds || 0) % 3600) / 60);
      return {
        id: c.id,
        name: c.name,
        phase: c.phase,
        status: phase,
        duration: mins > 0 ? `${hours}h ${mins}m` : `${hours}h`,
        startTime: c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000).toISOString() : null,
        url: `https://codeforces.com/contest/${c.id}`,
      };
    });
  });
}

export async function getProblem(contestId, index) {
  const numericContestId = Number(contestId);
  const normalizedIndex = String(index).trim().toUpperCase();
  const key = `${numericContestId}:${normalizedIndex}`;

  const map = await getProblemMap();
  let problem = map.get(key);

  if (!problem && !useFixtures()) {
    const standings = await fetchCf(
      `/contest.standings?contestId=${numericContestId}&from=1&count=1`
    );
    problem = standings?.problems?.find(
      (p) => String(p.index).toUpperCase() === normalizedIndex
    );
  }

  if (!problem) {
    throw new AppError(
      404,
      'NOT_FOUND',
      `Problem ${numericContestId}${normalizedIndex} not found on Codeforces`
    );
  }

  return {
    contestId: numericContestId,
    index: normalizedIndex,
    name: problem.name,
    tags: Array.isArray(problem.tags) ? problem.tags : [],
    rating: problem.rating ?? null,
    url: `https://codeforces.com/contest/${numericContestId}/problem/${normalizedIndex}`,
  };
}
