import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role, ContentStatus } from '@prisma/client';
import { revalidatePath } from 'next/cache';

const mockAct = vi.hoisted(() => ({
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Evidence Act',
  titleEn: 'Evidence Act',
  slug: 'evidence-act',
  category: 'ACTS',
  description: null,
  documentUrl: '/api/media/editorial/acts/2026-12-25-doc.pdf',
  fileSize: 1024,
  publishDate: null,
  status: 'PUBLISHED' as const,
}));

vi.mock('@/lib/auth', () => ({
  auth: vi.fn().mockResolvedValue({
    user: { id: 'admin-1', role: Role.ADMIN, email: 'admin@example.com' },
  }),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn().mockResolvedValue({ id: 'admin-1', role: Role.ADMIN, isActive: true }),
    },
    actLaw: {
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue(mockAct),
      create: vi.fn().mockResolvedValue(mockAct),
      update: vi.fn().mockResolvedValue(mockAct),
      delete: vi.fn().mockResolvedValue(mockAct),
      deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
  },
}));

import {
  createActAction,
  updateActAction,
  deleteActAction,
  bulkDeleteActsAction,
} from '../admin-act.actions';

describe('admin-act.actions ISR revalidation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('revalidates /acts-and-laws and /admin/acts on create', async () => {
    const res = await createActAction({
      title: 'Evidence Act',
      category: 'ACTS',
      documentUrl: '/api/media/editorial/acts/2026-12-25-doc.pdf',
      status: ContentStatus.PUBLISHED,
    });
    expect(res.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/acts-and-laws');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/acts');
  });

  it('revalidates /acts-and-laws and /admin/acts on update', async () => {
    const res = await updateActAction({
      id: mockAct.id,
      title: 'Evidence Act Updated',
      category: 'ACTS',
      status: ContentStatus.PUBLISHED,
    });
    expect(res.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/acts-and-laws');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/acts');
  });

  it('revalidates /acts-and-laws and /admin/acts on delete', async () => {
    const res = await deleteActAction({ id: mockAct.id });
    expect(res.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/acts-and-laws');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/acts');
  });

  it('revalidates /acts-and-laws and /admin/acts on bulk delete', async () => {
    const res = await bulkDeleteActsAction({
      ids: [mockAct.id, '22222222-2222-4222-8222-222222222222'],
    });
    expect(res.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/acts-and-laws');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/acts');
  });

  it('revalidates Nepali ऐन तथा कानून routes when creating a Nepali act with PDF', async () => {
    const res = await createActAction({
      title: 'नेपालको संविधान, २०७२',
      category: 'NE_CONSTITUTION',
      documentUrl: '/api/media/editorial/acts/2026-12-25-samvidhan.pdf',
      status: ContentStatus.PUBLISHED,
    });
    expect(res.success).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/nepali/ain-kanun');
    expect(revalidatePath).toHaveBeenCalledWith('/nepali');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/nepali/acts');
    expect(revalidatePath).toHaveBeenCalledWith('/admin/nepali');
  });

  it('rejects Nepali ऐन तथा कानून creation without a PDF document', async () => {
    const res = await createActAction({
      title: 'नेपालको संविधान, २०७२',
      category: 'NE_CONSTITUTION',
      documentUrl: '',
      status: ContentStatus.PUBLISHED,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error).toContain('PDF');
    }
  });
});
