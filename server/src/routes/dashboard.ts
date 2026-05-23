import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { startOfDay, endOfDay } from '../lib/dateUtils';

const router = Router();
router.use(authMiddleware);

router.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [total, completedToday, overdue, urgent, completedTotal] = await Promise.all([
    prisma.task.count({ where: { userId, status: 'PENDING' } }),
    prisma.task.count({
      where: { userId, status: 'COMPLETED', completedAt: { gte: todayStart, lte: todayEnd } },
    }),
    prisma.task.count({
      where: { userId, status: 'PENDING', dueDate: { lt: now } },
    }),
    prisma.task.count({ where: { userId, status: 'PENDING', priority: 'URGENT' } }),
    prisma.task.count({ where: { userId, status: 'COMPLETED' } }),
  ]);

  const recentTasks = await prisma.task.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    take: 5,
    include: { category: true, tags: { include: { tag: true } } },
  });

  res.json({ total, completedToday, overdue, urgent, completedTotal, recentTasks });
});

export default router;
