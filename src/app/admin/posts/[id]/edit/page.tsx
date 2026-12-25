import AdminEditPostView from '@/components/admin/AdminEditPostView';

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: 'en' | 'ne' }>;
}) {
  const { id } = await params;
  const { lang: queryLang } = await searchParams;
  const lang: 'en' | 'ne' = queryLang === 'ne' ? 'ne' : 'en';

  return <AdminEditPostView id={id} lang={lang} />;
}
