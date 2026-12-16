import { AppError } from '../../utils/AppError.js';

const CF_API_BASE = 'https://codeforces.com/api';
const PROBLEM_CACHE_TTL_MS = 5 * 60 * 1000;
export const CF_MIN_INTERVAL_MS = 2000;

let problemCache = {
  expiresAt: 0,
  byKey: new Map(),
};

let lastRequestAt = 0;
let throttleChain = Promise.resolve();

export function resetCfStateForTest() {
  lastRequestAt = 0;
  throttleChain = Promise.resolve();
  problemCache = { expiresAt: 0, byKey: new Map() };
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

async function fetchCf(path) {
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
  const encoded = encodeURIComponent(String(handle).trim());
  const users = await fetchCf(`/user.info?handles=${encoded}`);
  const user = users?.[0];
  if (!user) {
    throw new AppError(404, 'NOT_FOUND', `Codeforces user '${handle}' not found`);
  }

  return {
    handle: user.handle,
    rating: user.rating ?? null,
    rank: user.rank ?? null,
    maxRating: user.maxRating ?? null,
    maxRank: user.maxRank ?? null,
  };
}

export async function getUserSubmissions(handle, count = 20) {
  const encoded = encodeURIComponent(String(handle).trim());
  const submissions = await fetchCf(`/user.status?handle=${encoded}&from=1&count=${count}`);
  return Array.isArray(submissions) ? submissions : [];
}

async function getProblemMap() {
  const now = Date.now();
  if (problemCache.expiresAt > now && problemCache.byKey.size > 0) {
    return problemCache.byKey;
  }

  const result = await fetchCf('/problemset.problems');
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

export async function getProblem(contestId, index) {
  const numericContestId = Number(contestId);
  const normalizedIndex = String(index).trim().toUpperCase();
  const key = `${numericContestId}:${normalizedIndex}`;

  const map = await getProblemMap();
  let problem = map.get(key);

  if (!problem) {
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
