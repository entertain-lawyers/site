import AdminEditPostView from '@/components/admin/AdminEditPostView';

export default async function EditNepaliPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AdminEditPostView
      id={id}
      lang="ne"
      nepaliOnly={true}
      backHref="/admin/nepali/posts"
    />
  );
}
