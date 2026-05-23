import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/tasks
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const { status, priority, categoryId, tagId, search } = req.query;

  const tasks = await prisma.task.findMany({
    where: {
      userId,
      ...(status && { status: status as 'PENDING' | 'COMPLETED' }),
      ...(priority && { priority: priority as 'LOW' | 'MEDIUM' | 'URGENT' }),
      ...(categoryId && { categoryId: categoryId as string }),
      ...(tagId && { tags: { some: { tagId: tagId as string } } }),
      ...(search && {
        OR: [
          { title: { contains: search as string } },
          { description: { contains: search as string } },
        ],
      }),
    },
    include: { category: true, tags: { include: { tag: true } } },
    orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
  });

  res.json(tasks);
});

// POST /api/tasks
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const { title, description, dueDate, priority, categoryId, tagIds } = req.body;

  if (!title) {
    res.status(400).json({ error: 'Título é obrigatório.' });
    return;
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      priority: priority || 'MEDIUM',
      userId,
      categoryId: categoryId || undefined,
      tags: tagIds?.length
        ? { create: tagIds.map((tagId: string) => ({ tagId })) }
        : undefined,
    },
    include: { category: true, tags: { include: { tag: true } } },
  });

  res.status(201).json(task);
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const id = req.params.id as string;
  const { title, description, dueDate, priority, status, categoryId, tagIds } = req.body;

  const existing = await prisma.task.findFirst({ where: { id, userId } });
  if (!existing) {
    res.status(404).json({ error: 'Tarefa não encontrada.' });
    return;
  }

  const completedAt = status === 'COMPLETED' && existing.status !== 'COMPLETED'
    ? new Date()
    : status === 'PENDING'
    ? null
    : undefined;

  if (tagIds !== undefined) {
    await prisma.taskTag.deleteMany({ where: { taskId: id } });
  }

  const task = await prisma.task.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      ...(priority !== undefined && { priority }),
      ...(status !== undefined && { status }),
      ...(completedAt !== undefined && { completedAt }),
      ...(categoryId !== undefined && { categoryId: categoryId || null }),
      ...(tagIds !== undefined && {
        tags: { create: tagIds.map((tagId: string) => ({ tagId })) },
      }),
    },
    include: { category: true, tags: { include: { tag: true } } },
  });

  res.json(task);
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.userId!;
  const id = req.params.id as string;

  const existing = await prisma.task.findFirst({ where: { id, userId } });
  if (!existing) {
    res.status(404).json({ error: 'Tarefa não encontrada.' });
    return;
  }

  await prisma.task.delete({ where: { id } });
  res.status(204).send();
});

export default router;
