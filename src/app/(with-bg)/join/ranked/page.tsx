import { getAuthUser } from '@/lib/helper';
import JoinCasualForm from './form';
import FrostedGlassCard from '@/components/ui/frostedGlassCard';
import MarioButton from '@/components/ui/marioButton';
import Link from 'next/link';
import { handleSignIn } from '@/lib/auth-actions';

export default async function joinCasual() {
  const user = await getAuthUser();

  //console.log(user);

  if (!user) {
    return (
      <FrostedGlassCard className='pt-10'>
        <h1>You&apos;re not logged in!</h1>
        <p>
          To join a ranked race you must be logged in! You can either log in
          now, or join a casual race which doesn&apos;t need an account
        </p>
        <form action={handleSignIn}>
          <MarioButton type='submit'>Login</MarioButton>
        </form>
        <Link href='/'>
          <MarioButton>Go Home</MarioButton>
        </Link>
      </FrostedGlassCard>
    );
  }

  return <JoinCasualForm user={user}></JoinCasualForm>;
}
