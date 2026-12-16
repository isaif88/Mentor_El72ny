import * as resourceService from '../services/resource.service.js';

export async function listResources(req, res, next) {
  try {
    const result = await resourceService.listResources(req.query);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
