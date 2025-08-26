import { auth } from '@/auth';
import { InputForm } from './onBoardingForm';
import { redirect } from 'next/navigation';
import { doesUserIdExist } from '@/lib/MongoDB/userDb';

export default async function Home() {
  const session = await auth();
  let defaultName = null;
  let defaultPFP = null;

  if (session && session.user) {
    defaultName = session.user.name;
    defaultPFP = session.user.image;
  }

  //if user is not logged in redirect them
  if (!session) {
    redirect('/login');
  }

  //handle if user has already created an account
  if (session.user?.id && (await doesUserIdExist(session.user?.id))) {
    redirect('/profile/me');
  }

  return (
    <InputForm
      defaultName={defaultName}
      defaultUserName={null}
      defaultPFP={defaultPFP}
    />
  );
}
