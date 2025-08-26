import { ObjectId } from 'mongodb';
import { UserProfile } from '../MongoDB/userDb';
import { redisClient } from './redisConnect';
import { cookieUserID, getAuthUser, shuffleArray } from '../helper';
import SuperJSON from 'superjson';
import { redirect } from 'next/navigation';

const TTL_SECONDS = 60;

export type RankedRaceSchema = {
  _id: ObjectId;
  status: 'normal' | 'hostClosed' | 'reportClosed' | 'raceEnded';
  raceCode: string;
  createdTime: Date;
  playerNum: number;
  host: string;
  players: {
    player: UserProfile;
    checkIn: Date;
  }[];
  joiningPlayers: {
    playerID: string;
    username: string;
    timestamp: Date;
  }[];
  invalidRaceReports: {
    playerID: string;
    timestamp: Date;
  }[];
  maxRacePlayers: 12 | 24;
  raceEndedReports: {
    playerID: string;
    timestamp: Date;
  }[];
  reportsNeeded: {
    playerID: string;
    reportPlayerIDs: string[];
  }[];
  raceEndedTime: Date | undefined;
  playerPositionReports: {
    playerID: string;
    reports: {
      playerID: string;
      position: number;
    }[];
    timestamp: Date;
  }[];
  rankChange:
    | undefined
    | {
        timestamp: Date;
        players: {
          playerID: string;
          position: number;
          rankDiff: number;
          //zero rank if two players were computed to have the same position
          //lost rank if 3 or more players had the same position
          message: 'normal' | 'zeroRank' | 'lostRank';
        }[];
      };
  avgRank: number;
  notInRaceReports: {
    playerID: string;
    timestamp: Date;
  }[];
  firstTimeSkipOfRaceReport: {
    playerID: string;
  }[];
  recentlyLeftPlayers: {
    playerID: string;
    rank: number;
    timeStamp: Date;
  }[];
};

const indexKey24p = 'rankedRaceIndex24p';
const indexKey12p = 'rankedRaceIndex12p';
const genLockKey = (raceID: string) => `lock:rankedRace:${raceID}`;
export const genRaceKey = (raceID: string) => `rankedRace:${raceID}`;

const client = redisClient;

export const acquireRankedLock = async (raceID: string): Promise<void> => {
  const lockKey = genLockKey(raceID);
  const lockAcquired = await client.set(lockKey, 'locked', {
    NX: true,
    PX: 500,
  });

  if (!lockAcquired) {
    //if the lock wasn't acquired try again in 10ms
    await new Promise((resolve) => setTimeout(resolve, 10));
    return await acquireRankedLock(raceID);
  }
};

export const releaseRankedLock = async (raceID: string) => {
  await client.del(genLockKey(raceID));
};

const avgRankOfRace = (race: RankedRaceSchema) => {
  const rankArray = race.players.map((p) => p.player.rank);
  const rankSum = rankArray.reduce((acc, val) => acc + val, 0);
  const avgRank = rankSum / rankArray.length;
  return avgRank;
};

export const createRankedRace = async (
  raceCode: string,
  username: string,
  numPlayers: 12 | 24
) => {
  const authUser = await getAuthUser();
  if (!authUser) {
    throw Error('Expected User to be logged in to join a ranked race!');
  }
  const newUser = authUser;
  newUser.username = username;
  const newRace: RankedRaceSchema = {
    _id: new ObjectId(),
    status: 'normal',
    raceCode,
    playerNum: 1,
    players: [],
    joiningPlayers: [],
    invalidRaceReports: [],
    maxRacePlayers: numPlayers,
    raceEndedReports: [],
    playerPositionReports: [],
    rankChange: undefined,
    createdTime: new Date(),
    host: authUser._id,
    raceEndedTime: undefined,
    avgRank: newUser.rank,
    reportsNeeded: [],
    notInRaceReports: [],
    firstTimeSkipOfRaceReport: [],
    recentlyLeftPlayers: [],
  };
  const raceKey = genRaceKey(newRace._id.toString());
  newRace.players.push({ player: newUser, checkIn: new Date() });

  await client.set(raceKey, SuperJSON.stringify(newRace), { EX: TTL_SECONDS });
  const indexKey = numPlayers === 12 ? indexKey12p : indexKey24p;
  //index by average rank
  await client.zAdd(indexKey, {
    score: newRace.avgRank,
    value: raceKey,
  });
  return newRace;
};

export const findRankedRaces = async (numPlayers: 12 | 24, rank: number) => {
  const indexKey = numPlayers === 12 ? indexKey12p : indexKey24p;
  const userID = await cookieUserID();
  const foundRaces: RankedRaceSchema[] = [];
  const indexResults = await client.zRangeByScoreWithScores(indexKey, 0, 1000);
  const sortedResults = indexResults
    .map(({ value, score }) => ({
      value,
      score,
      diff: Math.abs(score - rank),
    }))
    .sort((a, b) => a.diff - b.diff);
  for (const result of sortedResults) {
    const raceKey = result.value;
    if (foundRaces.length >= 3) break;
    const raceData = await client.get(raceKey);
    if (!raceData) {
      //remove race that doesn't exists/wasn't found
      await client.zRem(indexKey, raceKey);
      continue;
    }
    const race: RankedRaceSchema = SuperJSON.parse(raceData);
    if (race.status !== 'normal') {
      //remove race that doesn't have a normal status
      await client.zRem(indexKey, raceKey);
      continue;
    }
    //if a player has reported a race skip it
    const playerReportedRace = race.invalidRaceReports.some(
      (r) => r.playerID === userID
    );
    if (playerReportedRace) continue;
    if (race.playerNum < Number(numPlayers)) {
      foundRaces.push(race);
    }
  }
  return foundRaces;
};

export const joiningRankedRace = async (raceID: string, username: string) => {
  //add user to the joining queue array of the race

  const raceKey = genRaceKey(raceID);
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await client.get(raceKey);
  if (!foundRace) {
    await releaseRankedLock(raceID);
    throw Error(`Unable to find Race with ID: ${raceID}`);
  }
  const race: RankedRaceSchema = SuperJSON.parse(foundRace);
  const alreadyJoining = race.joiningPlayers.some((p) => p.playerID === userID);
  //redirect to join page if already joining
  if (alreadyJoining) {
    await releaseRankedLock(raceID);
    return redirect(`/race/ranked/joining/${raceID}`);
  }
  const newJoiningUser = {
    playerID: userID,
    username,
    timestamp: new Date(),
  };
  //redirect to race page if already in race
  const alreadyInRace = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (alreadyInRace) {
    await releaseRankedLock(raceID);
    return redirect(`/race/ranked/${raceID}`);
  }
  race.joiningPlayers.push(newJoiningUser);

  await client.set(raceKey, SuperJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseRankedLock(raceID);

  return redirect(`/race/ranked/joining/${raceID}`);
};

export const joinRankedRace = async (raceID: string) => {
  //move user from joining queue array to being part of the race

  const raceKey = genRaceKey(raceID);
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await client.get(raceKey);

  if (!foundRace) {
    await releaseRankedLock(raceID);
    throw Error(`Unable to find Race with ID: ${raceID}`);
  }
  const race: RankedRaceSchema = SuperJSON.parse(foundRace);
  const alreadyJoined = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  //if user has already joined just redirect them to the race
  if (alreadyJoined) {
    await releaseRankedLock(raceID);
    return redirect(`/race/ranked/${race._id.toString()}`);
  }
  const joiningUser = race.joiningPlayers.find((p) => p.playerID === userID);
  if (!joiningUser) {
    await releaseRankedLock(raceID);
    throw Error('You are not part of this lobby!');
  }
  const newUser = await getAuthUser();
  if (!newUser) {
    throw Error('Expected User to be Authenticated to join a race!');
  }
  race.players.push({
    player: newUser,
    checkIn: new Date(),
  });

  race.joiningPlayers = race.joiningPlayers.filter(
    (p) => p.playerID !== userID
  );

  race.avgRank = avgRankOfRace(race);
  race.playerNum++;

  await client.set(raceKey, SuperJSON.stringify(race), { EX: TTL_SECONDS });
  const indexKey = race.maxRacePlayers === 12 ? indexKey12p : indexKey24p;
  await client.zAdd(indexKey, {
    score: race.avgRank,
    value: raceKey,
  });
  await releaseRankedLock(raceID);

  return redirect(`/race/ranked/${race._id.toString()}`);
};

export const reportRankedRaceIssue = async (raceID: string) => {
  const playerID = await cookieUserID();
  const raceKey = genRaceKey(raceID);
  await acquireRankedLock(raceID);
  const foundRaceString = await client.get(raceKey);
  if (!foundRaceString) {
    await releaseRankedLock(raceID);
    throw Error(`Could not find Race with ID: ${raceID}`);
  }
  const foundRace: RankedRaceSchema = SuperJSON.parse(foundRaceString);
  const playerPartInRace =
    foundRace.players.some((p) => p.player._id.toString() === playerID) ||
    foundRace.joiningPlayers.some((p) => p.playerID === playerID);
  if (!playerPartInRace) {
    await releaseRankedLock(raceID);
    throw Error(
      `Player (${playerID}) is not part of the race and can't report an issue with it`
    );
  }
  const playerAlreadyReported = foundRace.invalidRaceReports.some(
    (p) => p.playerID === playerID
  );
  if (playerAlreadyReported) {
    await releaseRankedLock(raceID);
    throw Error(
      `Player ${playerID} has already reported this race as invalid!`
    );
  }
  const newReport = {
    playerID,
    timestamp: new Date(),
  };
  foundRace.invalidRaceReports.push(newReport);
  //remove players from race if they exists
  foundRace.joiningPlayers = foundRace.joiningPlayers.filter(
    (p) => p.playerID !== playerID
  );
  foundRace.players = foundRace.players.filter(
    (p) => p.player._id.toString() !== playerID
  );
  foundRace.playerNum--;

  foundRace.avgRank = avgRankOfRace(foundRace);

  await client.set(raceKey, SuperJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });
  const indexKey = foundRace.maxRacePlayers === 12 ? indexKey12p : indexKey24p;
  await client.zAdd(indexKey, {
    score: foundRace.avgRank,
    value: raceKey,
  });

  await releaseRankedLock(raceID);
};

export const getRankedRace = async (raceID: string) => {
  const raceKey = genRaceKey(raceID);
  const foundRaceString = await client.get(raceKey);
  if (!foundRaceString) {
    throw Error(`Race with ID: ${raceID} does not exist!`);
  }
  const foundRace: RankedRaceSchema = SuperJSON.parse(foundRaceString);
  return foundRace;
};

export const leaveRankedRace = async (raceID: string) => {
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const race = await getRankedRace(raceID);
  const userInRace = race.players.find(
    (p) => p.player._id.toString() === userID
  );
  if (!userInRace) {
    await releaseRankedLock(raceID);
    throw Error("User is not in race, and can't leave!");
  }
  race.playerNum--;
  race.players = race.players.filter((p) => p.player._id.toString() !== userID);

  const raceKey = genRaceKey(raceID);

  if (race.playerNum === 0) {
    await client.del(raceKey);
    const indexKey = race.maxRacePlayers === 12 ? indexKey12p : indexKey24p;
    await client.zRem(indexKey, raceKey);
    return;
  }

  const userIsHost = userID === race.host;

  if (userIsHost) {
    race.status = 'hostClosed';
  }

  race.avgRank = avgRankOfRace(race);

  race.recentlyLeftPlayers.push({
    playerID: userID,
    rank: userInRace.player.rank,
    timeStamp: new Date(),
  });

  await client.set(raceKey, SuperJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseRankedLock(raceID);

  const indexKey = race.maxRacePlayers === 12 ? indexKey12p : indexKey24p;

  if (userIsHost) {
    await client.zRem(indexKey, raceKey);
    return;
  }

  await client.zAdd(indexKey, {
    score: race.avgRank,
    value: raceKey,
  });
};

export const updatePlayerCheckIn = async (raceID: string, playerID: string) => {
  await acquireRankedLock(raceID);
  const race = await getRankedRace(raceID);
  const foundUser = race.players.find(
    (p) => p.player._id.toString() === playerID
  );
  if (!foundUser) {
    await releaseRankedLock(raceID);
    throw Error("User is not in race so can't update their check in!");
  }
  foundUser.checkIn = new Date();
  const raceKey = genRaceKey(raceID);
  await client.set(raceKey, SuperJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseRankedLock(raceID);
};

export const reportRaceEnded = async (raceID: string) => {
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await getRankedRace(raceID);
  const userInRace = foundRace.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (!userInRace) {
    await releaseRankedLock(raceID);
    throw Error(
      'Cannot report that a race has ended in a race that you are not in!'
    );
  }
  if (foundRace.players.length < 5) {
    await releaseRankedLock(raceID);
    throw Error(
      'There must be at least 5 people in a lobby to report that a race has ended!'
    );
  }
  const userAlreadyReported = foundRace.raceEndedReports.some(
    (r) => r.playerID === userID
  );
  if (userAlreadyReported) {
    await releaseRankedLock(raceID);
    throw Error(
      'User has already reported that the race has ended and cannot report it again!'
    );
  }
  if (foundRace.raceEndedReports.length < 4) {
    const newReport = {
      playerID: userID,
      timestamp: new Date(),
    };
    foundRace.raceEndedReports.push(newReport);
    await client.set(genRaceKey(raceID), SuperJSON.stringify(foundRace), {
      EX: TTL_SECONDS,
    });
    await releaseRankedLock(raceID);
    return;
  }
  //if we have gotten here that means that there is more than 5 reports of a race having being ended, so we should change the status
  foundRace.status = 'raceEnded';
  foundRace.raceEndedReports = [];
  foundRace.raceEndedTime = new Date();
  const players = foundRace.players.map((p) => p.player);
  const randomPlayers = shuffleArray(players);
  const randomPlayersLen = randomPlayers.length;
  let idx = 0;
  for (const playerObj of foundRace.players) {
    const player = playerObj.player;
    const playersToReport = [];
    for (let i = 0; i < 3; i++) {
      //use a circular array to add random players to an array of players to report
      playersToReport.push(
        randomPlayers[idx % randomPlayersLen]._id.toString()
      );
      idx++;
    }
    foundRace.reportsNeeded.push({
      playerID: player._id.toString(),
      reportPlayerIDs: playersToReport,
    });
  }
  await client.set(genRaceKey(raceID), SuperJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });
  await releaseRankedLock(raceID);
};

export const cancelReportRaceEnded = async (raceID: string) => {
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await getRankedRace(raceID);
  const userInRace = foundRace.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (!userInRace) {
    await releaseRankedLock(raceID);
    throw Error('Player is not in race!');
  }
  if (foundRace.status === 'raceEnded') {
    //if race has already ended silently fail
    await releaseRankedLock(raceID);
    return;
  }
  foundRace.raceEndedReports = foundRace.raceEndedReports.filter(
    (r) => r.playerID !== userID
  );
  await client.set(genRaceKey(raceID), SuperJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });
  await releaseRankedLock(raceID);
};

export const skipReportRaceEnded = async (raceID: string) => {
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await getRankedRace(raceID);
  const userInRace = foundRace.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (!userInRace) {
    await releaseRankedLock(raceID);
    throw Error('User is not in race!');
  }
  const userAlreadyReported = foundRace.raceEndedReports.some(
    (r) => r.playerID === userID
  );
  if (userAlreadyReported) {
    await releaseRankedLock(raceID);
    throw Error('User has already reported that the race has ended!');
  }
  const playerAlreadySkipped = foundRace.firstTimeSkipOfRaceReport.some(
    (r) => r.playerID === userID
  );
  if (playerAlreadySkipped) {
    await releaseRankedLock(raceID);
    throw Error('Player has already skipped, and cannot skip again!');
  }
  foundRace.firstTimeSkipOfRaceReport.push({ playerID: userID });
  //blank player report
  foundRace.playerPositionReports.push({
    playerID: userID,
    reports: [],
    timestamp: new Date(),
  });
  await client.set(genRaceKey(raceID), SuperJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });
  await releaseRankedLock(raceID);
};

export type PlayerPositionReport = { playerID: string; position: number };

export const reportPlayerPos = async (
  raceID: string,
  reports: PlayerPositionReport[]
) => {
  const userID = await cookieUserID();
  await acquireRankedLock(raceID);
  const foundRace = await getRankedRace(raceID);
  const playersUserNeedsToReport = foundRace.reportsNeeded.find(
    (report) => report.playerID === userID
  )?.reportPlayerIDs;
  if (!playersUserNeedsToReport) {
    await releaseRankedLock(raceID);
    throw Error(
      `User ${userID} is not in the race, and can't report the positions of the people who are`
    );
  }
  for (const playerToReport of playersUserNeedsToReport) {
    const playerPos = reports.find(
      (report) => report.playerID === playerToReport
    )?.position;
    if (playerPos === undefined) {
      await releaseRankedLock(raceID);
      throw Error(`Position of player ${playerToReport} wasn't submitted!`);
    }
    //if the position is 0, it means that the player was not in the race
    if (playerPos === 0) {
      foundRace.notInRaceReports.push({
        playerID: playerToReport,
        timestamp: new Date(),
      });
      continue;
    }
    const playerReportsIndex = foundRace.playerPositionReports.findIndex(
      (p) => p.playerID === playerToReport
    );
    if (playerReportsIndex === -1) {
      foundRace.playerPositionReports.push({
        playerID: playerToReport,
        reports: [
          {
            playerID: userID,
            position: playerPos,
          },
        ],
        timestamp: new Date(),
      });
    } else {
      foundRace.playerPositionReports[playerReportsIndex].reports.push({
        playerID: userID,
        position: playerPos,
      });
      foundRace.playerPositionReports[playerReportsIndex].timestamp =
        new Date();
    }
  }
  //remove the reports needed for the user
  foundRace.reportsNeeded = foundRace.reportsNeeded.filter(
    (report) => report.playerID !== userID
  );
  await client.set(genRaceKey(raceID), SuperJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });
  await releaseRankedLock(raceID);
};
