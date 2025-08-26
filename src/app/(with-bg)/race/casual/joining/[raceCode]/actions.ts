'use server';

import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import { joinCasualRace, reportRaceIssue } from '@/lib/redis/casualRace';
import { redirect } from 'next/navigation';

export async function reportIncorrectSettings(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await reportRaceIssue(raceID);
  return redirect('/join/casual');
}

export async function reportCodeInvalid(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await reportRaceIssue(raceID);
  return redirect('/join/casual');
}

export async function confirmJoinedRace(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await joinCasualRace(raceID);
}
