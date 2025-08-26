import { parentPort } from 'worker_threads';
import { redisClient } from '../redis/redisConnect';
import {
  acquireRankedLock,
  getRankedRace,
  isFirstDateLesser,
  releaseRankedLock,
  batchUpdateRank,
} from './workerHelpers';
import SuperJSON from 'superjson';
import { RankedRaceSchema } from '../redis/rankedRace';

let indexKey: string | undefined = undefined;
let workerKey: string | undefined = undefined;

parentPort?.on('message', async (msg) => {
  if (msg === 'start12') {
    indexKey = 'rankedRaceIndex12p';
    workerKey = 'worker:ranked12p';
  } else if (msg === 'start24') {
    indexKey = 'rankedRaceIndex24p';
    workerKey = 'worker:ranked24p';
  } else {
    parentPort?.postMessage('Unrecognized command exiting');
    return;
  }
  //set that the worker is active (will timeout after 60 seconds if work is not complete)

  const acquiredWorkerLock = await redisClient.set(workerKey, 'active', {
    NX: true,
    EX: 60,
  });
  //if another worker is already running exit
  if (!acquiredWorkerLock) {
    parentPort?.postMessage('Other Worker Running, so exiting!');
    return;
  }

  const foundRacesStringArr = await redisClient.zRange(indexKey, 0, -1);
  const currTime = new Date();
  for (const raceID of foundRacesStringArr) {
    try {
      await acquireRankedLock(raceID);
      const race: RankedRaceSchema = await getRankedRace(raceID);
      //remove race if status is not normal or race ended
      if (race.status !== 'normal' && race.status !== 'raceEnded') {
        await removeRace(raceID);
        continue;
      }
      //if more than 3 reports of invalid race remove it
      if (race.invalidRaceReports.length >= 3) {
        race.status = 'reportClosed';
        await redisClient.set(raceID, SuperJSON.stringify(race), { EX: 120 });
        await removeRace(raceID);
        continue;
      }
      //remove invalid race reports that are greater than 30 mins
      race.invalidRaceReports = race.invalidRaceReports.filter((r) =>
        isFirstDateLesser(currTime, r.timestamp, 1800)
      );
      // remove players that have not contacted the server in the past 45 seconds and add them to the recently left queue
      const oldPlayers = race.players.filter(
        (p) => !isFirstDateLesser(currTime, p.checkIn, 45)
      );
      oldPlayers.forEach((p) =>
        race.recentlyLeftPlayers.push({
          playerID: p.player._id.toString(),
          rank: p.player.rank,
          timeStamp: currTime,
        })
      );
      race.players = race.players.filter((p) =>
        isFirstDateLesser(currTime, p.checkIn, 45)
      );

      // remove joining players that have not connected in 60 seconds
      race.joiningPlayers = race.joiningPlayers.filter((p) =>
        isFirstDateLesser(currTime, p.timestamp, 60)
      );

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

      //remove reports of players who were not in the race after 30 mins
      race.notInRaceReports = race.notInRaceReports.filter((r) =>
        isFirstDateLesser(currTime, r.timestamp, 30 * 60)
      );

      //remove recently left players if it has been more than 60 seconds
      race.recentlyLeftPlayers.filter((p) =>
        isFirstDateLesser(currTime, p.timeStamp, 40)
      );

      //if player has been reported to not be in the race 3 times remove them
      const notInRaceMap = new Map();
      race.notInRaceReports.forEach((r) =>
        appendToMapArray(r.playerID, 1, notInRaceMap)
      );
      const notInRaceArr = Array.from(notInRaceMap, ([playerID, reports]) => ({
        playerID,
        numReports: reports.length,
      }));
      notInRaceArr.forEach((r) => {
        if (r.numReports >= 3) {
          const playerID = r.playerID;
          race.players = race.players.filter(
            (p) => p.player._id.toString() !== playerID
          );
          race.notInRaceReports = race.notInRaceReports.filter(
            (r) => r.playerID !== playerID
          );
        }
      });

      //remove rank change results if it has been more than 30 seconds since they have been published
      if (race.rankChange?.timestamp) {
        const rankChangeExpired = isFirstDateLesser(
          currTime,
          race.rankChange.timestamp,
          30
        );
        if (rankChangeExpired) {
          race.rankChange = undefined;
        }
      }

      race.playerNum = race.players.length;

      race.avgRank = avgRankOfRace(race);

      if (race.status === 'normal') {
        await redisClient.set(raceID, SuperJSON.stringify(race), { EX: 60 });
        await redisClient.zAdd(indexKey, {
          score: race.avgRank,
          value: raceID,
        });
        await releaseRankedLock(raceID);
        continue;
      }

      //if we have gotten here that means that the race has ended

      //if everyone hasn't reported yet and it's been less than 60 seconds after the race has ended save the race and exit
      if (
        race.playerPositionReports.length !== race.players.length &&
        isFirstDateLesser(currTime, race.raceEndedTime ?? new Date(0), 9999)
      ) {
        await redisClient.set(raceID, SuperJSON.stringify(race), { EX: 60 });
        await redisClient.zAdd(indexKey, {
          score: race.avgRank,
          value: raceID,
        });
        await releaseRankedLock(raceID);
        continue;
      }

      //if we've gotten here we need to calculate the player position and put that into rank change

      const playerPos = calculatePlayerPositionInRace(race);
      //if a player position is -1 that means that they are not in the race
      const playersNotInRace = playerPos.filter((p) => p.pos === -1);
      playersNotInRace.forEach((p) =>
        race.notInRaceReports.push({
          playerID: p.playerID,
          timestamp: new Date(),
        })
      );

      type RankUpdate = {
        playerID: string;
        newRank: number;
        rankDiff: number;
        position: number;
      };

      const playersInRace = playerPos.filter((p) => p.pos !== -1);
      const updatedPlayerRank: RankUpdate[] = playersInRace
        .map((p) => {
          const playerRank = race.players.find(
            (pp) => pp.player._id.toString() === p.playerID
          )?.player.rank;
          if (playerRank === undefined) {
            parentPort?.postMessage(
              `Player Rank for player: ${p.playerID} could not be found!`
            );
            return null;
          } else {
            const updatedRank = updateRank(
              playerRank,
              p.pos,
              race.avgRank,
              race.maxRacePlayers
            );
            return {
              playerID: p.playerID,
              newRank: updatedRank,
              rankDiff: updatedRank - playerRank,
              position: p.pos,
            };
          }
        })
        .filter((r) => r !== null);

      if (!race.rankChange) {
        race.rankChange = { players: [], timestamp: new Date() };
      }

      updatedPlayerRank.forEach((r) => {
        race.rankChange?.players.push({
          playerID: r.playerID,
          position: r.position,
          rankDiff: r.rankDiff,
          message: 'normal',
        });
      });

      if (race.rankChange?.timestamp) race.rankChange.timestamp = new Date();

      //check if player positions overlap and if so deduct rank
      const posMap = new Map();
      playersInRace.forEach((p) =>
        appendToMapArray(p.pos.toString(), p.playerID, posMap)
      );
      const posArr = Array.from(posMap, ([pos, playerID]) => ({
        playerID,
        pos,
      }));
      posArr.forEach((a) => {
        if (a.playerID.length >= 3) {
          if (race.rankChange) {
            race.rankChange.players = race.rankChange.players.filter(
              (p) => !a.playerID.includes(p.playerID)
            );
          }
          a.playerID.forEach((id: string) => {
            race.rankChange?.players.push({
              playerID: id,
              position: a.pos,
              rankDiff: -50,
              message: 'lostRank',
            });
          });
        } else if (a.playerID.length === 2) {
          if (race.rankChange)
            race.rankChange.players = race.rankChange?.players.filter((p) =>
              a.playerID.some((id: string) => id === p.playerID)
            );
          a.playerID.forEach((id: string) => {
            race.rankChange?.players.push({
              playerID: id,
              position: a.pos,
              rankDiff: 0,
              message: 'zeroRank',
            });
          });
        }
      });

      race.raceEndedTime = undefined;
      race.status = 'normal';

      race.reportsNeeded = [];

      if (race.rankChange?.players) {
        await batchUpdateRank(
          race.rankChange?.players
            .map((p) => {
              const player = race.players.find(
                (pp) => p.playerID === pp.player._id.toString()
              )?.player;
              const currRank = player?.rank;
              if (currRank === undefined) {
                return null;
              }
              return {
                userId: p.playerID,
                newRank: p.rankDiff + currRank,
              };
            })
            .filter((r) => r !== null)
            //reduce the rank of players that recently left
            .concat(
              race.recentlyLeftPlayers.map((p) => {
                return { userId: p.playerID, newRank: p.rank - 50 };
              })
            )
        );
      }

      race.playerPositionReports = [];

      await redisClient.set(raceID, SuperJSON.stringify(race), { EX: 60 });
      await redisClient.zAdd(indexKey, {
        score: race.avgRank,
        value: raceID,
      });
      await releaseRankedLock(raceID);
      continue;
    } catch (err) {
      await removeRace(raceID);
      parentPort?.postMessage(
        `Unexpected Error: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    } finally {
      await releaseRankedLock(raceID);
    }
  }
  await redisClient.del(workerKey);
  parentPort?.postMessage('finished!');
});

const removeRace = async (raceString: string) => {
  await releaseRankedLock(raceString);
  if (!indexKey) {
    throw Error('Index Key is undefined!');
  }
  await redisClient.zRem(indexKey, raceString);
};

const calculatePlayerPositionInRace = (race: RankedRaceSchema) => {
  if (race.status !== 'raceEnded') {
    throw Error(
      'Race must be ended to determine the position of all of the players in the race'
    );
  }
  if (
    race.playerPositionReports.length !== race.players.length &&
    isFirstDateLesser(new Date(), race.raceEndedTime ?? new Date(0), 60)
  ) {
    throw Error(
      "All players must have responded or it must have been at least 60 seconds since the race ended to calculate the player's positions"
    );
  }
  let playerPosMap = new Map();

  //add the position reports to the map
  race.playerPositionReports.map((r) =>
    r.reports.map((rr) => {
      const key = rr.playerID;
      const pos = rr.position;
      playerPosMap = appendToMapArray(key, pos, playerPosMap);
    })
  );
  const playerPosArr = Array.from(playerPosMap, ([playerID, pos]) => ({
    playerID,
    pos: getMedian(pos),
  }));

  return playerPosArr;
};

function appendToMapArray<K, V>(key: K, value: V, map: Map<K, V[]>) {
  if (!map.has(key)) {
    map.set(key, []);
  }
  map.get(key)!.push(value);
  return map;
}

function getMedian(arr: number[]) {
  if (!Array.isArray(arr) || arr.length === 0) return -1;

  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }

  return sorted[mid];
}

export const avgRankOfRace = (race: RankedRaceSchema) => {
  const rankArray = race.players
    .map((p) => p.player.rank)
    .filter((r) => typeof r === 'number' && !isNaN(r));
  if (rankArray.length === 0) return 1000;
  const rankSum = rankArray.reduce((acc, val) => acc + val, 0);
  return rankSum / rankArray.length;
};

function updateRank(
  playerRank: number,
  playerPosition: number,
  lobbyAverageRank: number,
  lobbySize: 12 | 24
) {
  const MAX_RANK = 9999;
  const MIN_RANK = 1;

  const performance = (lobbySize - playerPosition) / (lobbySize - 1);

  const expectedPerformance =
    1 - (playerRank / MAX_RANK + lobbyAverageRank / MAX_RANK) / 2;

  const baseK = 50;
  const scalingFactor = Math.pow(playerRank / MAX_RANK, 0.6);

  let rankChange = baseK * scalingFactor * (performance - expectedPerformance);

  if (playerPosition <= 3) {
    // Higher ranks still get smaller guaranteed gain
    const minGain = Math.max(0.5, 5 * Math.pow(playerRank / MAX_RANK, 0.6));
    rankChange = Math.max(rankChange, minGain);
  }

  let newRank = playerRank + rankChange;

  newRank = Math.max(MIN_RANK, Math.min(MAX_RANK, newRank));

  return Math.ceil(newRank);
}
