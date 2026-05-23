import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response) => {
  const tags = await prisma.tag.findMany({
    where: { userId: req.userId! },
    include: { _count: { select: { tasks: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(tags);
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, color } = req.body;
  if (!name) { res.status(400).json({ error: 'Nome é obrigatório.' }); return; }

  const existing = await prisma.tag.findUnique({
    where: { name_userId: { name: name as string, userId: req.userId! } },
  });
  if (existing) { res.status(409).json({ error: 'Tag já existe.' }); return; }

  const tag = await prisma.tag.create({
    data: { name: name as string, color: (color as string) || '#EF4444', userId: req.userId! },
  });
  res.status(201).json(tag);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.tag.findFirst({ where: { id, userId: req.userId! } });
  if (!existing) { res.status(404).json({ error: 'Tag não encontrada.' }); return; }

  await prisma.tag.delete({ where: { id } });
  res.status(204).send();
});

export default router;
