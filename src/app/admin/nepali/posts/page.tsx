import AdminPostsDirectory from '@/components/admin/AdminPostsDirectory';

export default async function AdminNepaliPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string; category?: string; sub?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = ['publish', 'draft', 'trash'].includes(sp.status || '') ? sp.status! : 'all';
  const search = (sp.search || '').trim() || undefined;
  const category = sp.category ? Number(sp.category) || undefined : undefined;
  const sub = (sp.sub || '').trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  return (
    <AdminPostsDirectory
      lang="ne"
      status={status}
      search={search}
      category={category}
      sub={sub}
      page={page}
      mode="nepali"
    />
  );
}

export const dynamic = 'force-dynamic';
