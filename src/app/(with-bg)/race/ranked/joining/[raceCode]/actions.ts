'use server';

import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import { joinRankedRace, reportRankedRaceIssue } from '@/lib/redis/rankedRace';
import { redirect } from 'next/navigation';

export async function reportIncorrectSettings(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await reportRankedRaceIssue(raceID);
  return redirect('/join/ranked');
}

export async function reportCodeInvalid(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await reportRankedRaceIssue(raceID);
  return redirect('/join/ranked');
}

export async function confirmJoinedRace(data: FormData) {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  console.log('Joining ranked race');
  validObjectID(raceID);
  await joinRankedRace(raceID);
}
