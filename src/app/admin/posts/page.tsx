import AdminPostsDirectory from '@/components/admin/AdminPostsDirectory';

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; status?: string; search?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const lang: 'en' | 'ne' = sp.lang === 'ne' ? 'ne' : 'en';
  const status = ['publish', 'draft', 'trash'].includes(sp.status || '') ? sp.status! : 'all';
  const search = (sp.search || '').trim() || undefined;
  const category = sp.category ? Number(sp.category) || undefined : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  return (
    <AdminPostsDirectory
      lang={lang}
      status={status}
      search={search}
      category={category}
      page={page}
      mode="default"
    />
  );
}

export const dynamic = 'force-dynamic';
