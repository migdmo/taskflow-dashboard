import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response) => {
  const categories = await prisma.category.findMany({
    where: { userId: req.userId! },
    include: { _count: { select: { tasks: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(categories);
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, color } = req.body;
  if (!name) { res.status(400).json({ error: 'Nome é obrigatório.' }); return; }

  const existing = await prisma.category.findUnique({
    where: { name_userId: { name: name as string, userId: req.userId! } },
  });
  if (existing) { res.status(409).json({ error: 'Categoria já existe.' }); return; }

  const category = await prisma.category.create({
    data: { name: name as string, color: (color as string) || '#F59E0B', userId: req.userId! },
  });
  res.status(201).json(category);
});

router.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const { name, color } = req.body;

  const existing = await prisma.category.findFirst({ where: { id, userId: req.userId! } });
  if (!existing) { res.status(404).json({ error: 'Categoria não encontrada.' }); return; }

  const category = await prisma.category.update({
    where: { id },
    data: { ...(name && { name: name as string }), ...(color && { color: color as string }) },
  });
  res.json(category);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.category.findFirst({ where: { id, userId: req.userId! } });
  if (!existing) { res.status(404).json({ error: 'Categoria não encontrada.' }); return; }

  await prisma.category.delete({ where: { id } });
  res.status(204).send();
});

export default router;
