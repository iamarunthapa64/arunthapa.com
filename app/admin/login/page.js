import { redirect } from 'next/navigation';
import AdminLoginForm from '@/components/AdminLoginForm';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Login — Arun Thapa',
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  return (
    <section className="view" aria-label="Admin login">
      <AdminLoginForm />
    </section>
  );
}
