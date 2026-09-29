import { Router, Request, Response } from 'express';
import { NotificationService } from '../services/notificationService.js';

export const notificationsRouter = Router();

/**
 * GET /api/notifications
 * Audit log of recent notifications
 */
notificationsRouter.get('/', (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const logs = NotificationService.getRecentLogs(limit);
    res.json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
