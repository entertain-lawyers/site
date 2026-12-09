import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/lib/i18n';
import { SYLLABUS_CONFIG, isAuthoritativeSubject, findAuthoritativeSubject } from '@/lib/syllabus-config';
import { serializeJsonLd, getSiteUrl } from '@/lib/seo';
import SemesterFilterContent from '@/components/study/SemesterFilterContent';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  try {
    const semesters = await prisma.semester.findMany({
      select: { id: true },
    });
    return semesters.map((semester) => ({ id: semester.id }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const semester = await prisma.semester.findUnique({
    where: { id },
  });

  if (!semester) notFound();

  return {
    title: `${semester.name} Resources`,
    description: `Study materials, notes, case laws, and old questions for ${semester.name}.`,
    alternates: {
      canonical: `/semesters/${id}`,
    },
    openGraph: {
      title: `${semester.name} Resources`,
      description: `Study materials, notes, case laws, and old questions for ${semester.name}.`,
      url: `${getSiteUrl()}/semesters/${id}`,
    },
  };
}

export default async function SemesterPage({ params }: PageProps) {
  const dict = await getDictionary();
  const { id } = await params;

  const [semester, semesterResources] = await Promise.all([
    prisma.semester.findUnique({
      where: { id },
      include: {
        subjects: {
          orderBy: { order: 'asc' },
          include: {
            units: {
              orderBy: { order: 'asc' },
              include: {
                resources: {
                  where: {
                    status: 'PUBLISHED',
                  },
                  orderBy: [{ order: 'asc' }, { title: 'asc' }],
                  select: {
                    id: true,
                    title: true,
                    type: true,
                    metaTitle: true,
                    isPremium: true,
                    unitId: true,
                    author: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
                    createdBy: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
                  },
                },
              },
            },
            resources: {
              where: {
                status: 'PUBLISHED',
              },
              orderBy: [{ order: 'asc' }, { title: 'asc' }],
              select: {
                id: true,
                title: true,
                type: true,
                metaTitle: true,
                isPremium: true,
                unitId: true,
                author: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
                createdBy: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
              },
            },
          },
        },
      },
    }),
    prisma.resource.findMany({
      where: {
        semesterId: id,
        subjectId: null,
        status: 'PUBLISHED',
      },
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      select: {
        id: true,
        title: true,
        type: true,
        metaTitle: true,
        isPremium: true,
        unitId: true,
        author: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
        createdBy: { select: { name: true, image: true, bio: true, role: true, website: true, email: true } },
      },
    }),
  ]);

  if (!semester) {
    notFound();
  }

  // Filter subjects in authoritative 1..N order
  const semesterConfig = SYLLABUS_CONFIG.find((c) => c.order === semester.order);
  const subjects = semester.subjects
    .filter((sub) => {
      const hasContent = sub.resources.length > 0 || sub.units.some((u) => u.resources.length > 0);
      if (semesterConfig) {
        const isAuth = isAuthoritativeSubject(semester.order, sub.name);
        if (isAuth) return true;
        return hasContent;
      }
      return true;
    })
    .sort((a, b) => {
      if (semesterConfig) {
        const authA = findAuthoritativeSubject(semester.order, a.name);
        const authB = findAuthoritativeSubject(semester.order, b.name);
        if (authA && authB) return authA.order - authB.order;
        if (authA && !authB) return -1;
        if (!authA && authB) return 1;
      }
      return a.order - b.order;
    })
    .map((sub) => ({
      id: sub.id,
      name: sub.name,
      isAuthoritative: semesterConfig ? isAuthoritativeSubject(semester.order, sub.name) : true,
      units: sub.units.map((u) => ({
        id: u.id,
        name: u.name,
        title: u.title,
        resources: u.resources,
      })),
      resources: sub.resources,
    }));

  return (
    <div className="bg-background min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": `${getSiteUrl()}/`
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Semesters",
                "item": `${getSiteUrl()}/semesters`
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": semester.name,
                "item": `${getSiteUrl()}/semesters/${id}`
              }
            ]
          })
        }}
      />

      <SemesterFilterContent
        semesterId={semester.id}
        semesterName={semester.name}
        subjects={subjects}
        semesterResources={semesterResources}
        dict={{
          backToSemesters: dict.backToSemesters,
          subjects: dict.subjects,
          unitsAndResources: dict.unitsAndResources,
          all: dict.all,
          catLawNotes: dict.catLawNotes,
          catCaseLaws: dict.catCaseLaws,
          catOldQuestions: dict.catOldQuestions,
          catOthers: dict.catOthers,
          catHistoricalFacts: dict.catHistoricalFacts,
          study: dict.study,
          premium: dict.premium,
          noResourcesFound: dict.noResourcesFound,
          resources: dict.resources,
        }}
      />
    </div>
  );
}
