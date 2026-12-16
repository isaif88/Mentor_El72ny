import * as notificationService from '../services/notification.service.js';

export async function listNotifications(req, res, next) {
  try {
    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await notificationService.listNotifications(req.user.id, { unreadOnly });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function markRead(req, res, next) {
  try {
    const result = await notificationService.markNotificationRead(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    const result = await notificationService.markAllNotificationsRead(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
