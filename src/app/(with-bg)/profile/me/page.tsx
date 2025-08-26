import { getAuthUser, handleAuth } from '@/lib/helper';
import ProfilePage from './clientProfile';
import { redirect } from 'next/navigation';

export default async function Profile() {
  await handleAuth();

  const user = await getAuthUser();
  if (!user) {
    redirect('/login');
  }

  return <ProfilePage user={user}></ProfilePage>;
}
