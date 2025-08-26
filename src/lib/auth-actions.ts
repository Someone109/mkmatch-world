'use server';

import { auth, signOut } from '@/auth';
import { cookies, headers } from 'next/headers';
import { doesUserIdExist, getUser } from './MongoDB/userDb';
import { redirect } from 'next/navigation';

export async function handleSignIn() {
  // Get the current URL from headers
  const headersList = await headers();
  const referer = headersList.get('referer') || '/';

  // Create the callback URL
  const callbackUrl = encodeURIComponent(referer);

  // Redirect to login page with callback URL
  redirect(`/login?callbackUrl=${callbackUrl}`);
}

export async function handleSignOut() {
  const cookieStore = await cookies();
  if (cookieStore.get('userID')) cookieStore.delete('userID');
  if (cookieStore.get('localUserID')) cookieStore.delete('localUserID');
  cookieStore.delete('username');
  cookieStore.delete('playerNum');
  await signOut({ redirectTo: '/' });
}

export async function navBarSession() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { session: false, pfpUrl: '', name: 'U' };
  }
  const userExists = await doesUserIdExist(userId);
  if (!userExists) {
    return { session: true, pfpUrl: '', name: 'U' };
  }
  const foundUser = await getUser(userId);
  return { session: true, pfpUrl: foundUser.pfpUrl, name: foundUser.name };
}
