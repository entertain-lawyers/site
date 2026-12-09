'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  GraduationCap,
  Library,
  Lock,
} from 'lucide-react';
import ResourceTypeFilter from '@/components/study/ResourceTypeFilter';
import { Reveal } from '@/components/motion/primitives';
import AuthorBioTrigger from '@/components/author/AuthorBioTrigger';
import CaseCategoryBadge from '@/components/study/CaseCategoryBadge';
import CaseLawCategoryBadge from '@/components/study/CaseLawCategoryBadge';

export type SemesterResourceType = 'LAW_NOTE' | 'CASE_LAW' | 'OLD_QUESTION' | 'OTHER';

const VALID_RESOURCE_TYPES: readonly SemesterResourceType[] = [
  'LAW_NOTE',
  'CASE_LAW',
  'OLD_QUESTION',
  'OTHER',
];

const TYPE_COLORS: Record<string, string> = {
  LAW_NOTE:
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/40',
  CASE_LAW:
    'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/40',
  OLD_QUESTION:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/40',
  OTHER:
    'bg-gray-100 text-gray-800 border-gray-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-white/10',
};

export interface SemesterResourceAuthor {
  name: string | null;
  image: string | null;
  bio: string | null;
  role: string | null;
  website: string | null;
  email: string | null;
}

export interface SemesterResourceItem {
  id: string;
  title: string;
  type: SemesterResourceType | string;
  metaTitle: string | null;
  isPremium: boolean;
  unitId: string | null;
  author: SemesterResourceAuthor | null;
  createdBy: SemesterResourceAuthor | null;
}

export interface SemesterUnitItem {
  id: string;
  name: string;
  title: string | null;
  resources: SemesterResourceItem[];
}

export interface SemesterSubjectItem {
  id: string;
  name: string;
  isAuthoritative: boolean;
  units: SemesterUnitItem[];
  resources: SemesterResourceItem[];
}

export interface SemesterPageDict {
  backToSemesters: string;
  subjects: string;
  unitsAndResources: string;
  all: string;
  catLawNotes: string;
  catCaseLaws: string;
  catOldQuestions: string;
  catOthers: string;
  catHistoricalFacts: string;
  study: string;
  premium: string;
  noResourcesFound: string;
  resources: string;
}

interface SemesterFilterContentProps {
  semesterId: string;
  semesterName: string;
  subjects: SemesterSubjectItem[];
  semesterResources: SemesterResourceItem[];
  dict: SemesterPageDict;
}

function SearchParamsTypeSync({
  onTypeChange,
}: {
  onTypeChange: (type: SemesterResourceType | undefined) => void;
}) {
  const searchParams = useSearchParams();
  const rawType = searchParams.get('type');
  const nextType =
    rawType && VALID_RESOURCE_TYPES.includes(rawType as SemesterResourceType)
      ? (rawType as SemesterResourceType)
      : undefined;

  useEffect(() => {
    onTypeChange(nextType);
  }, [nextType, onTypeChange]);

  return null;
}

function buildResourceAuthor(resource: SemesterResourceItem) {
  const authorUser = resource.author ?? resource.createdBy;
  return {
    name: authorUser?.name || 'Entertain Lawyers',
    image: authorUser?.image || null,
    bio:
      authorUser?.bio ||
      'Entertain Lawyers provides comprehensive law notes, old questions, case laws, and study resources for law students and legal practitioners in Nepal.',
    role: authorUser?.role
      ? authorUser.role === 'ADMIN'
        ? 'Administrator'
        : authorUser.role === 'EDITOR'
          ? 'Editor'
          : 'Contributor'
      : 'Editorial Team',
    website: authorUser?.website || null,
    email: authorUser?.email || null,
  };
}

function SemesterResourceCard({
  resource,
  typeLabels,
  premiumLabel,
  headingLevel = 'h4',
  showCaseBadges = true,
}: {
  resource: SemesterResourceItem;
  typeLabels: Record<string, string>;
  premiumLabel: string;
  headingLevel?: 'h3' | 'h4';
  showCaseBadges?: boolean;
}) {
  const resourceAuthor = buildResourceAuthor(resource);
  const HeadingTag = headingLevel;

  return (
    <li>
      <div className="group relative flex flex-col justify-between h-full p-4 border border-border rounded-xl hover:border-accent hover:bg-surface-alt transition-all">
        <div>
          <div className="flex items-start justify-between mb-3 gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-md border tracking-wide ${
                  TYPE_COLORS[resource.type] || TYPE_COLORS.OTHER
                }`}
              >
                {typeLabels[resource.type] || 'Other'}
              </span>
              {showCaseBadges && resource.type === 'CASE_LAW' && (
                <>
                  <CaseCategoryBadge category={resource.metaTitle} size="sm" />
                  <CaseLawCategoryBadge category={resource.metaTitle} size="sm" />
                </>
              )}
            </div>
            {resource.isPremium && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-gold/10 text-gold-dark border border-gold/20 uppercase tracking-wider">
                <Lock className="w-3 h-3" />
                {premiumLabel}
              </span>
            )}
          </div>
          <HeadingTag className="text-[15px] font-semibold text-text-primary group-hover:text-accent transition-colors leading-snug">
            <Link
              href={`/resources/${resource.id}`}
              prefetch={false}
              className="focus:outline-none"
              {...(resource.type === 'OLD_QUESTION'
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              <span className="absolute inset-0" aria-hidden="true" />
              {resource.title}
            </Link>
          </HeadingTag>
        </div>
        <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
          <AuthorBioTrigger author={resourceAuthor} size="xs" showName />
        </div>
      </div>
    </li>
  );
}

export default function SemesterFilterContent({
  semesterId,
  semesterName,
  subjects,
  semesterResources,
  dict,
}: SemesterFilterContentProps) {
  const [selectedType, setSelectedType] = useState<SemesterResourceType | undefined>(undefined);

  const typeLabels: Record<string, string> = useMemo(
    () => ({
      LAW_NOTE: dict.catLawNotes,
      CASE_LAW: dict.catCaseLaws,
      OLD_QUESTION: dict.catOldQuestions,
      OTHER: dict.catHistoricalFacts,
    }),
    [dict]
  );

  const hasAnyResources = useMemo(() => {
    if (semesterResources.length > 0) return true;
    return subjects.some(
      (s) => s.resources.length > 0 || s.units.some((u) => u.resources.length > 0)
    );
  }, [semesterResources, subjects]);

  const filteredSemesterResources = useMemo(
    () =>
      selectedType
        ? semesterResources.filter((r) => r.type === selectedType)
        : semesterResources,
    [semesterResources, selectedType]
  );

  const activeSubjects = useMemo(() => {
    return subjects
      .map((sub) => {
        const filteredUnits = sub.units.map((unit) => ({
          ...unit,
          resources: selectedType
            ? unit.resources.filter((r) => r.type === selectedType)
            : unit.resources,
        }));
        const filteredResources = selectedType
          ? sub.resources.filter((r) => r.type === selectedType)
          : sub.resources;
        return {
          ...sub,
          units: filteredUnits,
          resources: filteredResources,
        };
      })
      .filter((sub) => {
        const hasContent =
          sub.resources.length > 0 || sub.units.some((u) => u.resources.length > 0);
        if (selectedType) {
          return hasContent;
        }
        return sub.isAuthoritative || hasContent;
      });
  }, [subjects, selectedType]);

  return (
    <>
      <Suspense fallback={null}>
        <SearchParamsTypeSync onTypeChange={setSelectedType} />
      </Suspense>

      {/* Header Section */}
      <div className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <Link
            href="/semesters"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-muted hover:text-accent mb-6 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {dict.backToSemesters}
          </Link>

          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-accent/10 rounded-2xl flex items-center justify-center flex-shrink-0 text-accent">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-navy dark:text-white tracking-tight">
                {semesterName}
              </h1>
              <p className="text-lg text-text-secondary mt-1">
                {activeSubjects.length} {dict.subjects} • {dict.unitsAndResources}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {hasAnyResources && (
          <div className="mb-10">
            <Suspense fallback={null}>
              <ResourceTypeFilter
                dict={{
                  all: dict.all,
                  catLawNotes: dict.catLawNotes,
                  catCaseLaws: dict.catCaseLaws,
                  catOldQuestions: dict.catOldQuestions,
                  catOthers: dict.catOthers,
                }}
              />
            </Suspense>
          </div>
        )}

        {filteredSemesterResources.length > 0 && (
          <Reveal index={0} perRow={1}>
            <section className="bg-surface border border-border rounded-2xl overflow-hidden shadow-soft transition-[box-shadow,border-color,background-color] hover:shadow-soft-lg mb-10">
              <div className="bg-amber-600 dark:bg-amber-950 dark:border-b dark:border-white/10 px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileQuestion className="w-6 h-6 text-amber-100" />
                  <h2 className="text-xl font-bold text-white">{dict.catOldQuestions}</h2>
                </div>
                <Link
                  href={`/study?semester=${semesterId}&type=OLD_QUESTION`}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-semibold transition-colors"
                >
                  {dict.study}
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="p-6">
                <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSemesterResources.map((resource) => (
                    <SemesterResourceCard
                      key={resource.id}
                      resource={resource}
                      typeLabels={typeLabels}
                      premiumLabel={dict.premium}
                      showCaseBadges={false}
                    />
                  ))}
                </ul>
              </div>
            </section>
          </Reveal>
        )}

        {activeSubjects.length > 0 ? (
          <div className="space-y-10">
            {activeSubjects.map((subject, i) => {
              const hasUnits = subject.units.length > 0;
              const unassignedResources = subject.resources.filter((r) => !r.unitId);

              return (
                <Reveal key={subject.id} index={i} perRow={1}>
                  <section className="bg-surface border border-border rounded-2xl overflow-hidden shadow-soft transition-[box-shadow,border-color,background-color] hover:shadow-soft-lg">
                    <div className="bg-navy dark:bg-zinc-900 dark:border-b dark:border-white/10 px-6 py-5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BookOpen className="w-6 h-6 text-blue-200" />
                        <h2 className="text-xl font-bold text-white">{subject.name}</h2>
                      </div>
                      <Link
                        href={`/study?semester=${semesterId}&subject=${subject.id}`}
                        prefetch={false}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-semibold transition-colors"
                      >
                        {dict.study}
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>

                    <div className="p-6">
                      {hasUnits ? (
                        <div className="space-y-8">
                          {subject.units.map((unit) => (
                            <div
                              key={unit.id}
                              className="border-b border-border/50 pb-8 last:border-0 last:pb-0"
                            >
                              <div className="mb-5 flex flex-wrap items-baseline gap-3">
                                <h3 className="text-lg font-bold text-navy dark:text-white">
                                  {unit.name}
                                </h3>
                                {unit.title && (
                                  <span className="text-sm font-medium text-text-secondary bg-surface-alt px-3 py-1 rounded-full border border-border">
                                    {unit.title}
                                  </span>
                                )}
                              </div>

                              {unit.resources.length > 0 ? (
                                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {unit.resources.map((resource) => (
                                    <SemesterResourceCard
                                      key={resource.id}
                                      resource={resource}
                                      typeLabels={typeLabels}
                                      premiumLabel={dict.premium}
                                    />
                                  ))}
                                </ul>
                              ) : (
                                <div className="bg-surface-alt border border-border border-dashed rounded-xl p-6 text-center">
                                  <p className="text-sm text-text-muted">{dict.noResourcesFound}</p>
                                </div>
                              )}
                            </div>
                          ))}

                          {unassignedResources.length > 0 && (
                            <div className="border-t border-border pt-8">
                              <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider mb-5 flex items-center gap-2">
                                <Library className="w-4 h-4" />
                                Additional {dict.resources}
                              </h3>
                              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {unassignedResources.map((resource) => (
                                  <SemesterResourceCard
                                    key={resource.id}
                                    resource={resource}
                                    typeLabels={typeLabels}
                                    premiumLabel={dict.premium}
                                  />
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ) : subject.resources.length > 0 ? (
                        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {subject.resources.map((resource) => (
                            <li key={resource.id}>
                              <Link
                                href={`/resources/${resource.id}`}
                                prefetch={false}
                                className="group flex flex-col justify-between h-full p-4 border border-border rounded-xl hover:border-accent hover:bg-surface-alt transition-all"
                                {...(resource.type === 'OLD_QUESTION'
                                  ? { target: '_blank', rel: 'noopener noreferrer' }
                                  : {})}
                              >
                                <div className="flex items-start justify-between mb-3 gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`text-xs font-bold px-2.5 py-1 rounded-md border tracking-wide ${
                                        TYPE_COLORS[resource.type] || TYPE_COLORS.OTHER
                                      }`}
                                    >
                                      {typeLabels[resource.type] || 'Other'}
                                    </span>
                                    {resource.type === 'CASE_LAW' && (
                                      <>
                                        <CaseCategoryBadge category={resource.metaTitle} size="sm" />
                                        <CaseLawCategoryBadge category={resource.metaTitle} size="sm" />
                                      </>
                                    )}
                                  </div>
                                  {resource.isPremium && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-gold/10 text-gold-dark border border-gold/20 uppercase tracking-wider">
                                      <Lock className="w-3 h-3" />
                                      {dict.premium}
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-[15px] font-semibold text-text-primary group-hover:text-accent transition-colors leading-snug">
                                  {resource.title}
                                </h3>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="bg-surface-alt border border-border border-dashed rounded-xl p-8 text-center">
                          <Library className="w-8 h-8 text-text-muted mx-auto mb-3" />
                          <p className="text-text-secondary">{dict.noResourcesFound}</p>
                        </div>
                      )}
                    </div>
                  </section>
                </Reveal>
              );
            })}
          </div>
        ) : filteredSemesterResources.length === 0 ? (
          <div className="bg-surface border border-border rounded-2xl p-16 text-center shadow-sm">
            <div className="w-16 h-16 bg-surface-alt rounded-full flex items-center justify-center mx-auto mb-4 text-text-muted">
              <Library className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-navy dark:text-white mb-2">
              {dict.noResourcesFound}
            </h3>
            <p className="text-text-secondary">{dict.noResourcesFound}</p>
          </div>
        ) : null}
      </div>
    </>
  );
}
