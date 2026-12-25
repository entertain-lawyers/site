import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import ActForm from '@/app/admin/acts/ActForm';

export default async function NewNepaliActPage() {
  const session = await auth();
  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  return <ActForm isEdit={false} lang="ne" />;
}
