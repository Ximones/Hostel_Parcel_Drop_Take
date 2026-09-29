import { Router, Request, Response } from 'express';
import { dbHelper } from '../db/database.js';
import { SlotService } from '../services/slotService.js';

export const statsRouter = Router();

/**
 * GET /api/stats
 * Dashboard overview metrics
 */
statsRouter.get('/', (_req: Request, res: Response) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartIso = todayStart.toISOString();

    const overdueThreshold = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    const pendingCount = dbHelper.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM parcels WHERE status IN ('pending_pickup', 'overdue')`
    )?.count || 0;

    const overdueCount = dbHelper.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM parcels WHERE status IN ('pending_pickup', 'overdue') AND received_at <= ?`,
      [overdueThreshold]
    )?.count || 0;

    const collectedTodayCount = dbHelper.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM parcels WHERE status = 'collected' AND collected_at >= ?`,
      [todayStartIso]
    )?.count || 0;

    const receivedTodayCount = dbHelper.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM parcels WHERE received_at >= ?`,
      [todayStartIso]
    )?.count || 0;

    const totalResidents = dbHelper.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM residents WHERE status = 'active'`
    )?.count || 0;

    const slotStats = SlotService.getSlotStats();

    // Courier distribution for active parcels
    const courierBreakdown = dbHelper.all(
      `SELECT courier_name, COUNT(*) as count 
       FROM parcels 
       WHERE status IN ('pending_pickup', 'overdue') 
       GROUP BY courier_name 
       ORDER BY count DESC`
    );

    res.json({
      success: true,
      stats: {
        pendingCount,
        overdueCount,
        collectedTodayCount,
        receivedTodayCount,
        totalResidents,
        slotStats,
        courierBreakdown
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
