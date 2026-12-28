import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import ActsAndLawsClient, { type ActItem } from '@/components/acts/ActsAndLawsClient';
import { isMissingTableError } from '@/lib/prisma-errors';
import { ACTS_CACHE_TAG } from '@/lib/cache-tags';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Acts and Laws — Nepal Legal Documents & Regulations',
  description:
    'Get all the important Acts, Laws & Regulations of Nepal in alphabetical order. View and download official PDF legal documents, Constitution, Rules, and Ordinances.',
  alternates: {
    canonical: '/acts-and-laws',
  },
};

const getCachedEnglishActs = unstable_cache(
  async (): Promise<ActItem[]> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await prisma.actLaw.findMany({
          where: {
            status: 'PUBLISHED',
            NOT: { category: { startsWith: 'NE_' } },
          },
          orderBy: { title: 'asc' },
          select: {
            id: true,
            title: true,
            titleEn: true,
            slug: true,
            category: true,
            description: true,
            documentUrl: true,
            fileSize: true,
            publishDate: true,
            status: true,
          },
        });
      } catch (error) {
        if (isMissingTableError(error)) {
          return [];
        }
        if (attempt === 1) {
          console.error('[acts-and-laws] Database error:', error);
          throw error;
        }
      }
    }
    return [];
  },
  ['public-acts-and-laws'],
  { revalidate: 3600, tags: [ACTS_CACHE_TAG] }
);

export default async function ActsAndLawsPage() {
  const acts = await getCachedEnglishActs();
  return <ActsAndLawsClient initialActs={acts} />;
}
