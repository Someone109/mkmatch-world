'use server';

import { formatZodError, turnstileVerify } from '@/lib/helper';
import { z } from 'zod';
import { createCasualRace } from '@/lib/redis/casualRace';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

const FormSchema = z.object({
  raceCode: z
    .string()
    .min(6, {
      message: 'Your lobby code must be 6 characters.',
    })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Lobby code must be alphanumeric.',
    }),
  username: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(20, { message: 'Username must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Username must be alphanumeric with no spaces',
    }),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

export const handleRaceCodeSubmit = async (
  raceCode: string,
  cfTurnstileResponse: string
) => {
  const cookieStore = await cookies();
  const username = cookieStore.get('username')?.value;

  const result = FormSchema.safeParse({
    raceCode,
    username,
    cfTurnstileResponse,
  });

  if (!result.success) {
    throw new Error(`Error ${formatZodError(result.error)}`);
  }

  await turnstileVerify(cfTurnstileResponse);

  if (!raceCode) {
    throw Error('Unable to get raceCode');
  }
  raceCode = raceCode.toUpperCase();

  if (!username) {
    throw Error('Username is undefined, try joining a new game!');
  }
  const playerNumCookie = cookieStore.get('playerNum')?.value;
  if (!playerNumCookie)
    throw Error(
      'Unable to number of players to create for lobby from Cookie! Please try joining a new race!'
    );
  const numPlayers = playerNumCookie === '12' ? 12 : 24;
  const createdRace = await createCasualRace(raceCode, username, numPlayers);

  redirect(`/race/casual/${createdRace._id}`);
};
