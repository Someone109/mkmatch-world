'use server';

import { cookieUserID } from '@/lib/helper';
import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import {
  cancelReportRaceEnded,
  getRankedRace,
  leaveRankedRace,
  PlayerPositionReport,
  reportPlayerPos,
  reportRaceEnded,
} from '@/lib/redis/rankedRace';
import { redirect } from 'next/navigation';

export const leaveRankedRaceAction = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  await leaveRankedRace(raceID);
  validObjectID(raceID);
  await raceID;
  return redirect('/join');
};

export const reportRaceEndedAction = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  await reportRaceEnded(raceID);
};

export const cancelRaceEndedAction = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  await cancelReportRaceEnded(raceID);
};

export const reportPlayerPositionAction = async (data: FormData) => {
  const raceID = data.get('raceCode')?.toString();
  console.log(raceID);
  if (!raceID) {
    throw Error('Race ID is required!');
  }
  const reports: PlayerPositionReport[] = [];
  const foundRace = await getRankedRace(raceID);
  if (!foundRace) {
    throw Error(`Race with ID ${raceID} not found!`);
  }
  const currPlayerID = await cookieUserID();
  const playersToReport = foundRace.reportsNeeded.find(
    (player) => player.playerID === currPlayerID
  )?.reportPlayerIDs;
  if(!playersToReport || playersToReport.length === 0) {
    throw Error('You have no players to report!');
  }
  playersToReport.forEach((report) => {
    const playerID = report;
    const position = data.get(`${playerID}position`);
    const playerNotInRace = data.get(`${playerID}notInRace`);
    if ((typeof position !== 'string' || !position) && !playerNotInRace) {
      throw Error(`Position for player ${playerID} is required!`);
    }
    const positionNumber = position ? parseInt(position.toString(), 10) : 0;
    if (
      isNaN(positionNumber) ||
      positionNumber < 0 ||
      positionNumber > foundRace.playerNum
    ) {
      throw Error(`Invalid position ${position} for player ${playerID}!`);
    }
    reports.push({
      playerID,
      position: positionNumber,
    });
  });

  await reportPlayerPos(raceID, reports);
};
