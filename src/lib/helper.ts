import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { ZodError } from 'zod';
import { doesUserIdExist, getUser } from './MongoDB/userDb';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';
import { SignJWT, jwtVerify } from 'jose';
import path from 'path';
import fs from 'fs';
import SuperJSON from 'superjson';

let bgImages: undefined | string[] = undefined;

function mapZodErrors(error: ZodError): string[] {
  return error.issues.map((e) => {
    const path = e.path.join('.');
    return path ? `${path}: ${e.message}` : e.message;
  });
}

export function formatZodError(error: ZodError): string {
  return mapZodErrors(error).join('\n');
}

export async function handleAuth() {
  const session = await auth();
  //redirect to login if not signed in
  if (!session?.user?.id) {
    return redirect('/login');
  }
  //handle if user has not be added to database yet
  if (!(await doesUserIdExist(session.user.id))) {
    return redirect('/onboarding');
  }
}

export async function getAuthUser() {
  const session = await auth();
  if (session?.user?.id) {
    const foundUser = await getUser(session.user.id);
    if (!foundUser) return redirect('/onboarding');
    return foundUser;
  }
  return undefined;
}

export async function handleOnboarding() {
  const session = await auth();
  if (session?.user?.id) {
    const foundUser = await getUser(session.user.id);
    if (!foundUser) return redirect('/onboarding');
  }
}

//get Rank string based on rank number
export function getRankString(rank: number): string {
  const rankTiers = [
    { threshold: 2000, label: 'Copper' },
    { threshold: 3000, label: 'Iron' },
    { threshold: 5000, label: 'Bronze' },
    { threshold: 7000, label: 'Silver' },
    { threshold: 9000, label: 'Gold' },
  ];

  for (const tier of rankTiers) {
    if (rank < tier.threshold) {
      return tier.label;
    }
  }

  return 'Champion';
}

export function getRandomElement<T>(arr: T[]): T {
  const index = Math.floor(Math.random() * arr.length);
  return arr[index];
}

async function createSignedUserID(userID: string) {
  return await new SignJWT({ userID })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(new TextEncoder().encode(process.env.JWT_SECRET));
}

export async function verifySignedUserID(token: string) {
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET)
    );
    return payload.userID as string;
  } catch {
    return null;
  }
}

// create/return the cookie with the user's id
// create both a local and server cookie with the user's id
export async function cookieUserID(userID?: string) {
  const cookieStore = await cookies();

  //userID will be passed by sign so update the userID instantly and overwrite past userID
  if (userID) {
    const signedID = await createSignedUserID(userID);
    cookieStore.set('userID', signedID, { httpOnly: true });
    cookieStore.set('localUserID', userID, { httpOnly: false });

    return cookieUserID();
  }

  const userIDcookie = cookieStore.get('userID');

  //TODO:
  //const localuserIDCookie = cookieStore.get('localUserID');
  //if usersID cookies exists return it
  if (userIDcookie) {
    const verifiedUserIDString = await verifySignedUserID(userIDcookie.value);
    if (verifiedUserIDString) return verifiedUserIDString;
  }

  //if user is logged in set their userID to their logged in user account ID
  const session = await auth();

  if (session?.user?.id) {
    const signedID = await createSignedUserID(session.user.id);
    cookieStore.set('userID', signedID, { httpOnly: true });
    cookieStore.set('localUserID', session.user.id, { httpOnly: false });

    return cookieUserID();
  }

  //if user is not logged in set their userID to a random ID
  const randomID = new ObjectId().toString();
  const signedID = await createSignedUserID(randomID);
  cookieStore.set('userID', signedID, { httpOnly: true });
  cookieStore.set('localUserID', randomID, { httpOnly: false });
  return cookieUserID();
}

export function getBgImages() {
  if (bgImages) return bgImages;
  const ImageDir = path.join(process.cwd(), '/public/bgImages');
  const imageFiles = fs.readdirSync(ImageDir);
  const imagePaths = imageFiles.map((i) => `/bgImages/${i}`);
  bgImages = imagePaths;
  return getBgImages();
}

export function createSSEStream({
  intervalMS,
  onTick,
  onError,
  onAbort,
}: {
  intervalMS: number;
  onTick: () => Promise<unknown>;
  onError?: (e: unknown) => { status: number; error: string };
  onAbort?: () => void;
}) {
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  async function tick() {
    try {
      const payload = await onTick();
      const data =
        typeof payload === 'object' && payload !== null
          ? { status: 200, ...payload }
          : { status: 200, data: payload };

      writer.write(`data: ${SuperJSON.stringify(data)}\n\n`);
    } catch (e) {
      const errorPayload = onError?.(e) ?? {
        status: 500,
        error: 'Unhandled stream error',
      };
      writer.write(`data: ${SuperJSON.stringify(errorPayload)}\n\n`);
      cleanup(); // stop and close stream
    }
  }

  const interval = setInterval(tick, intervalMS);
  tick(); // send first event instantly

  function cleanup() {
    clearInterval(interval);
    writer.close();
    onAbort?.();
  }

  return {
    stream: stream.readable,
    writer,
    cleanup,
  };
}

export async function turnstileVerify(token: string) {
  const res = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY!,
        response: token,
      }),
    }
  );

  const data = await res.json();
  if (!data.success) {
    throw new Error('Turnstile verification failed.');
  }
}

export function shuffleArray<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
