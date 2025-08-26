'use server';
import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import {
  leaveCasualRace,
  playerNumReportCasualRace,
} from '@/lib/redis/casualRace';
import { redirect } from 'next/navigation';

export const leaveCasualRaceAction = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  await leaveCasualRace(raceID);
  return redirect('/join');
};

export const reportPlayerNum = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  validObjectID(raceID);
  const playerNum = data.get('playerCount')?.toString();
  if (!playerNum) {
    throw Error('Player Num is required');
  }
  await playerNumReportCasualRace(raceID, Number(playerNum));
};
