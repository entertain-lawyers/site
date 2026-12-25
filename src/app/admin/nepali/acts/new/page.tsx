import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import ActForm from '@/app/admin/acts/ActForm';
import { NEPALI_ACT_CATEGORIES, type NepaliActCategoryValue } from '@/modules/acts/act.constants';

export default async function NewNepaliActPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const { category } = await searchParams;
  const validDefaultCategory = NEPALI_ACT_CATEGORIES.some((c) => c.value === category)
    ? (category as NepaliActCategoryValue)
    : undefined;

  return <ActForm isEdit={false} lang="ne" defaultCategory={validDefaultCategory} />;
}
