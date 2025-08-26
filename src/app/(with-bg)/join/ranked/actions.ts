'use server';

import {
  formatZodError,
  getAuthUser,
  getRandomElement,
  turnstileVerify,
} from '@/lib/helper';
import { nameOk } from '@/lib/moderation';
import { editUser } from '@/lib/MongoDB/userDb';
import {
  findRankedRaces,
  joiningRankedRace,
  RankedRaceSchema,
} from '@/lib/redis/rankedRace';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export const joinRankedAction = async (formData: JoinRankedFormValues) => {
  const zodParse = joinRankedSchema.safeParse(formData);
  if (!zodParse.success) {
    throw Error(formatZodError(zodParse.error));
  }

  const token = formData['cfTurnstileResponse'];
  await turnstileVerify(token);

  const isNameOk = await nameOk(formData.name);
  if (!isNameOk) {
    throw Error(
      'Your username has been flagged for harmful/offensive content!'
    );
  }
  const user = await getAuthUser();
  if (!user)
    throw Error('Expected user to be logged in to join a ranked race!');
  if (formData.updateProfile) {
    user.username = formData.name;
    await editUser(user);
  }
  const playerCountNum = formData.playerCount === '12' ? 12 : 24;
  const foundRaces = await findRankedRaces(playerCountNum, user.rank);

  let probOfNewRace = 100;
  //reduce probability of creating a new race by 15% for each open slot that is found
  foundRaces.forEach((race: RankedRaceSchema) => {
    probOfNewRace -= (playerCountNum - race.playerNum) * 15;
  });
  probOfNewRace = Math.max(probOfNewRace, 0);
  const generateNewRace = Math.random() * 100 < probOfNewRace;
  const cookieStore = await cookies();
  cookieStore.set('username', formData.name, { httpOnly: false });
  cookieStore.set('playerNum', formData.playerCount, { httpOnly: false });
  if (generateNewRace) {
    redirect('/race/ranked/new');
  } else {
    const raceToJoin = getRandomElement(foundRaces);
    return await joiningRankedRace(raceToJoin._id.toString(), formData.name);
  }
};

type JoinRankedFormValues = z.infer<typeof joinRankedSchema>;

const joinRankedSchema = z.object({
  name: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(20, { message: 'Username must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Username must be alphanumeric with no spaces',
    }),
  updateProfile: z.boolean().optional(),
  playerCount: z.enum(['12', '24']),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});
