import { parentPort } from 'worker_threads';
import SuperJSON from 'superjson';
import { CasualRaceSchema } from '../redis/casualRace';
import {
  getRandomElementWorker as getRandomElement,
  isFirstDateGreater,
  isFirstDateLesser,
  getCasualRace,
  acquireCasualLockWorker as acquireCasualLock,
  releaseCasualLockWorker,
} from './workerHelpers';
import { redisClient } from '../redis/redisConnect';

let indexKey: string | undefined = undefined;
let workerKey: string | undefined = undefined;

parentPort?.on('message', async (msg) => {
  if (msg === 'start12') {
    indexKey = 'casualRaceIndex12p';
    workerKey = 'worker:casual12p';
  } else if (msg === 'start24') {
    indexKey = 'casualRaceIndex24p';
    workerKey = 'worker:casual24p';
  } else {
    parentPort?.postMessage('Unrecognized Command exiting!');
    return;
  }
  const acquiredWorkerLock = await redisClient.set(workerKey, 'active', {
    NX: true,
    EX: 60,
  });
  //if another worker is already running exit
  if (!acquiredWorkerLock) {
    parentPort?.postMessage('Other Worker Running, so exiting!');
    return;
  }

  //set that the worker is active (will timeout after 60 seconds if work is not complete)
  await redisClient.set(workerKey, 'active', { EX: 60 });
  const foundRacesStringArr = await redisClient.zRange(indexKey, 0, -1);
  const currTime = new Date();
  for (const raceID of foundRacesStringArr) {
    try {
      await acquireCasualLock(raceID);
      const race: CasualRaceSchema = await getCasualRace(raceID);
      //remove races if status is not normal
      if (race.status !== 'normal') {
        await removeRace(raceID);
        continue;
      }
      //if 3 or more reports of invalid race remove it
      if (race.invalidRaceReports.length >= 3) {
        race.status = 'reportClosed';
        await redisClient.set(raceID, SuperJSON.stringify(race));
        await removeRace(raceID);
        continue;
      }
      //remove invalid race reports that are greater than 30 mins
      race.invalidRaceReports = race.invalidRaceReports.filter((r) =>
        isFirstDateLesser(currTime, r.timestamp, 1800)
      );
      // remove players that have not contacted the server in the past 45 seconds
      race.players = race.players.filter((p) =>
        isFirstDateLesser(currTime, p.checkIn, 45)
      );
      // remove joining players that have not connected in 60 seconds
      race.joiningPlayers = race.joiningPlayers.filter((p) =>
        isFirstDateLesser(currTime, p.timestamp, 60)
      );

      const lastNeededReportTime =
        race.neededReports.at(-1)?.timestamp ?? new Date(0);
      const oldNeededReport = isFirstDateGreater(
        currTime,
        lastNeededReportTime,
        120
      );
      if (oldNeededReport) {
        const shiftedPlayer = race.neededReports.shift();
        if (shiftedPlayer) {
          race.players = race.players.filter(
            (p) => p.player._id.toString() !== shiftedPlayer.playerID
          );
        }
      }

      //check if conditions are right for a new report to be needed
      const lastReport = race.playersReports.at(-1);
      const oldLastReport = isFirstDateGreater(
        currTime,
        lastReport?.timestamp ?? new Date(0),
        120
      );

      //TODO: Revert after testing changes
      const oldGame = isFirstDateGreater(currTime, race.createdTime, 0);
      //parentPort?.postMessage(`Old Game is ${oldGame}`);
      const reportAlreadyQueued = race.neededReports.length !== 0;
      const newReportNeeded =
        (oldLastReport || (!lastReport && oldGame)) && !reportAlreadyQueued;
      if (newReportNeeded) {
        let reportingCandidates = race.players;
        //filter out players that could report playerNum from players that have already reported
        reportingCandidates = reportingCandidates.filter(
          (p) =>
            !race.playersReports.some(
              (r) => r.playerID === p.player._id.toString()
            )
        );
        //if everyone has already reported, add them all back
        if (reportingCandidates.length === 0) {
          reportingCandidates = race.players;
        }
        const reportingPlayer = getRandomElement(reportingCandidates);
        race.neededReports.push({
          playerID: reportingPlayer.player._id.toString(),
          timestamp: currTime,
        });
      }

      //only keep last 3 reports
      if (race.playersReports.length > 3) race.playersReports.shift();

      const needToCalculatePlayerNum =
        race.playersReports.at(-1)?.status === 'new';
      if (needToCalculatePlayerNum) {
        const weightedPlayerNum: number[] = [];
        //make more recent reports add more to the playerNum array
        race.playersReports.forEach((r, idx) => {
          for (let j = 0; j <= idx; j++) {
            weightedPlayerNum.push(r.numPlayers);
          }
        });
        const totalPlayerNum = weightedPlayerNum.reduce(
          (acc, curr) => acc + curr,
          0
        );
        race.playerNum = Math.ceil(totalPlayerNum / weightedPlayerNum.length);
        race.playersReports[race.playersReports.length - 1].status = 'old';
      }

      //check if host is in race
      const hostInRace = race.players.some(
        (p) => p.player._id.toString() === race.host
      );
      if (!hostInRace) {
        race.status = 'hostClosed';
        await redisClient.set(raceID, SuperJSON.stringify(race), {
          EX: 60,
        });
        await removeRace(raceID);
        continue;
      }

      await redisClient.set(raceID, SuperJSON.stringify(race), { EX: 60 });
      await redisClient.zAdd(indexKey, {
        score: race.playerNum,
        value: raceID,
      });
      await releaseCasualLockWorker(raceID);
    } catch (err) {
      await removeRace(raceID);
      parentPort?.postMessage(
        `Unexpected Error: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }
  }
  await redisClient.set(workerKey, 'active', { EX: 5 });

  parentPort?.postMessage('finished!');
});

const removeRace = async (raceString: string) => {
  await releaseCasualLockWorker(raceString);
  if (!indexKey) {
    throw Error('Index Key is undefined!');
  }
  await redisClient.zRem(indexKey, raceString);
};
