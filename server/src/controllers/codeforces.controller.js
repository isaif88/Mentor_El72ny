import * as codeforcesVerifyService from '../services/codeforcesVerify.service.js';
import { getContestList, getProblemset } from '../services/codeforces/index.js';

export async function startVerification(req, res, next) {
  try {
    const result = await codeforcesVerifyService.startVerification(
      req.user.id,
      req.body.handle
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function checkVerification(req, res, next) {
  try {
    const result = await codeforcesVerifyService.checkVerification(
      req.user.id,
      req.user.role
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function listContests(_req, res, next) {
  try {
    const items = await getContestList();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
}

export async function listProblems(req, res, next) {
  try {
    const tag = String(req.query.tag || '').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(req.query.limit) || 60, 1), 150);

    let items = await getProblemset();

    if (tag && tag !== 'all') {
      items = items.filter((p) => p.tags.some((t) => t.toLowerCase() === tag));
    }

    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          `${p.contestId}${p.index}`.toLowerCase().includes(search) ||
          p.tags.some((t) => t.toLowerCase().includes(search))
      );
    }

    return res.json({ items: items.slice(0, limit), total: items.length });
  } catch (err) {
    return next(err);
  }
}
