import * as upsolveService from '../services/upsolve.service.js';

export async function listUpsolveItems(req, res, next) {
  try {
    const result = await upsolveService.listUpsolveItems(req.user.id, req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createUpsolveItem(req, res, next) {
  try {
    const result = await upsolveService.createUpsolveItem(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function updateUpsolveItem(req, res, next) {
  try {
    const result = await upsolveService.updateUpsolveItem(
      req.user.id,
      req.params.id,
      req.body.status
    );
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
