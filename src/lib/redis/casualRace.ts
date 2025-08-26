import { ObjectId } from 'mongodb';
import { redisClient } from './redisConnect';
import { UserProfile } from '../MongoDB/userDb';
import { cookieUserID, getAuthUser } from '../helper';
import { redirect } from 'next/navigation';
import superJSON from 'superjson';

const indexKey24p = 'casualRaceIndex24p';
const indexKey12p = 'casualRaceIndex12p';
const genLockKey = (raceID: string) => `lock:casualRace:${raceID}`;

const client = redisClient;
const TTL_SECONDS = 60; //TTL for a race

export const genRaceKey = (raceID: string) => `casualRace:${raceID}`;

export const acquireCasualLock = async (raceID: string): Promise<void> => {
  const lockKey = genLockKey(raceID);
  const lockAcquired = await client.set(lockKey, 'locked', {
    NX: true,
    PX: 500,
  });

  if (!lockAcquired) {
    //if the lock wasn't acquired try again in 10ms
    await new Promise((resolve) => setTimeout(resolve, 10));
    return await acquireCasualLock(raceID);
  }
};

export const releaseCasualLock = async (raceID: string) => {
  await client.del(genLockKey(raceID));
};

export const createCasualRace = async (
  raceCode: string,
  username: string,
  numPlayers: 12 | 24
) => {
  const hostUid = await cookieUserID();
  let newUser = undefined;
  const authUser = await getAuthUser();
  if (!authUser) {
    const newAnonPlayer: UserProfile = {
      _id: hostUid,
      username,
      name: 'Anon',
      pfpUrl: `${process.env.CURR_DOMAIN}/uploads/default.jpg`,
      rank: -1,
    };
    newUser = newAnonPlayer;
  } else {
    newUser = authUser;
    newUser.username = username;
  }
  const newRace: CasualRaceSchema = {
    _id: new ObjectId(),
    host: hostUid,
    status: 'normal',
    raceCode,
    playerNum: 1,
    players: [],
    neededReports: [],
    playersReports: [],
    createdTime: new Date(),
    joiningPlayers: [],
    invalidRaceReports: [],
    maxRacePlayers: numPlayers,
  };
  const raceKey = genRaceKey(newRace._id.toString());
  newRace.players.push({ player: newUser, checkIn: new Date() });

  await client.set(raceKey, superJSON.stringify(newRace), { EX: TTL_SECONDS });
  const indexKey = numPlayers === 12 ? indexKey12p : indexKey24p;
  //index by playerNum
  await client.zAdd(indexKey, {
    score: newRace.players.length,
    value: raceKey,
  });
  return newRace;
};

export type CasualRaceSchema = {
  _id: ObjectId;
  status: 'normal' | 'hostClosed' | 'reportClosed';
  raceCode: string;
  playerNum: number;
  createdTime: Date;
  host: string;
  players: {
    player: UserProfile;
    checkIn: Date;
  }[];
  neededReports: {
    playerID: string;
    timestamp: Date;
  }[];
  playersReports: {
    playerID: string;
    timestamp: Date;
    numPlayers: number;
    status: 'new' | 'old';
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
};

type Report = {
  playerID: string;
  timestamp: Date;
  numPlayers: number;
  status: 'new' | 'old';
};

export const findCasualRaces = async (numPlayers: 12 | 24) => {
  //get all races without 24 players
  const indexKey = numPlayers === 12 ? indexKey12p : indexKey24p;
  const userID = await cookieUserID();
  const foundRaces: CasualRaceSchema[] = [];
  const raceKeys = (await client.zRangeByScore(
    indexKey,
    0,
    Number(numPlayers) - 1
  )) as string[];

  for (const raceKey of raceKeys) {
    if (foundRaces.length >= 3) break;
    const raceData = await client.get(raceKey);
    if (!raceData) {
      //remove race that doesn't exists/wasn't found
      await client.zRem(indexKey, raceKey);
      continue;
    }
    const race: CasualRaceSchema = superJSON.parse(raceData);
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

export const joiningCasualRace = async (raceID: string, username: string) => {
  //add user to the joining queue array of the race

  const raceKey = genRaceKey(raceID);
  const userID = await cookieUserID();
  await acquireCasualLock(raceID);
  const foundRace = await client.get(raceKey);
  if (!foundRace) {
    await releaseCasualLock(raceID);
    throw Error(`Unable to find Race with ID: ${raceID}`);
  }
  const race: CasualRaceSchema = superJSON.parse(foundRace);
  const alreadyJoining = race.joiningPlayers.some((p) => p.playerID === userID);
  //redirect to join page if already joining
  if (alreadyJoining) {
    await releaseCasualLock(raceID);
    return redirect(`/race/casual/joining/${raceID}`);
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
    await releaseCasualLock(raceID);
    return redirect(`/race/casual/${raceID}`);
  }
  race.joiningPlayers.push(newJoiningUser);
  race.playerNum += 1;

  race.playersReports.push({
    playerID: 'system',
    timestamp: new Date(),
    numPlayers: race.playerNum,
    status: 'new',
  });

  const indexKey = race.maxRacePlayers === 12 ? indexKey12p : indexKey24p;

  await client.zAdd(indexKey, {
    score: race.playerNum,
    value: raceKey,
  });

  await client.set(raceKey, superJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseCasualLock(raceID);

  return redirect(`/race/casual/joining/${raceID}`);
};

export const joinCasualRace = async (raceID: string) => {
  //move user from joining queue array to being part of the race

  const raceKey = genRaceKey(raceID);
  const userID = await cookieUserID();
  await acquireCasualLock(raceID);
  const foundRace = await client.get(raceKey);

  if (!foundRace) {
    await releaseCasualLock(raceID);
    throw Error(`Unable to find Race with ID: ${raceID}`);
  }
  const race: CasualRaceSchema = superJSON.parse(foundRace);
  const alreadyJoined = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  //if user has already joined just redirect them to the race
  if (alreadyJoined) {
    await releaseCasualLock(raceID);
    return redirect(`/race/casual/${race._id.toString()}`);
  }
  const joiningUser = race.joiningPlayers.find((p) => p.playerID === userID);
  if (!joiningUser) {
    await releaseCasualLock(raceID);
    throw Error('You are not part of this lobby!');
  }
  let newUser = undefined;
  const authUser = await getAuthUser();
  if (!authUser) {
    const newAnonPlayer: UserProfile = {
      _id: userID,
      username: joiningUser.username,
      name: 'Anon',
      pfpUrl: `${process.env.CURR_DOMAIN}/uploads/default.jpg`,
      rank: -1,
    };
    newUser = newAnonPlayer;
  } else {
    newUser = authUser;
    newUser = { ...authUser, username: joiningUser.username };
  }
  race.players.push({
    player: newUser,
    checkIn: new Date(),
  });

  race.joiningPlayers = race.joiningPlayers.filter(
    (p) => p.playerID !== userID
  );

  await client.set(raceKey, superJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseCasualLock(raceID);

  return redirect(`/race/casual/${race._id.toString()}`);
};

export const reportRaceIssue = async (raceID: string) => {
  const playerID = await cookieUserID();
  const raceKey = genRaceKey(raceID);
  await acquireCasualLock(raceID);
  const foundRaceString = await client.get(raceKey);
  if (!foundRaceString) {
    await releaseCasualLock(raceID);
    throw Error(`Could not find Race with ID: ${raceID}`);
  }
  const foundRace: CasualRaceSchema = superJSON.parse(foundRaceString);
  const playerPartInRace =
    foundRace.players.some((p) => p.player._id.toString() === playerID) ||
    foundRace.joiningPlayers.some((p) => p.playerID === playerID);
  if (!playerPartInRace) {
    await releaseCasualLock(raceID);
    throw Error(
      `Player (${playerID}) is not part of the race and can't report an issue with it`
    );
  }
  const playerAlreadyReported = foundRace.invalidRaceReports.some(
    (p) => p.playerID === playerID
  );
  if (playerAlreadyReported) {
    await releaseCasualLock(raceID);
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

  await client.set(raceKey, superJSON.stringify(foundRace), {
    EX: TTL_SECONDS,
  });

  foundRace.playersReports.push({
    playerID: 'system',
    timestamp: new Date(),
    numPlayers: foundRace.playerNum,
    status: 'new',
  });

  const indexKey = foundRace.maxRacePlayers === 12 ? indexKey12p : indexKey24p;

  await client.zAdd(indexKey, {
    score: foundRace.playerNum,
    value: raceKey,
  });

  releaseCasualLock(raceID);
};

export const getCasualRace = async (raceID: string) => {
  const raceKey = genRaceKey(raceID);
  const foundRaceString = await client.get(raceKey);
  if (!foundRaceString) {
    throw Error(`Race with ID: ${raceID} does not exist!`);
  }
  const foundRace: CasualRaceSchema = superJSON.parse(foundRaceString);
  return foundRace;
};

export const leaveCasualRace = async (raceID: string) => {
  const userID = await cookieUserID();
  await acquireCasualLock(raceID);
  const race = await getCasualRace(raceID);
  const userInRace = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (!userInRace) {
    await releaseCasualLock(raceID);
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
    race.neededReports = [];
    race.playersReports = [];
  }

  await client.set(raceKey, superJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseCasualLock(raceID);

  const indexKey = race.maxRacePlayers === 12 ? indexKey12p : indexKey24p;

  if (userIsHost) {
    await client.zRem(indexKey, raceKey);
    return;
  }

  await client.zAdd(indexKey, {
    score: race.playerNum,
    value: raceKey,
  });
};

export const updatePlayerCheckIn = async (raceID: string, playerID: string) => {
  await acquireCasualLock(raceID);
  const race = await getCasualRace(raceID);
  const foundUser = race.players.find(
    (p) => p.player._id.toString() === playerID
  );
  if (!foundUser) {
    await releaseCasualLock(raceID);
    throw Error("User is not in race so can't update their check in!");
  }
  foundUser.checkIn = new Date();
  const raceKey = genRaceKey(raceID);
  await client.set(raceKey, superJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseCasualLock(raceID);
};

export const playerNumReportCasualRace = async (
  raceID: string,
  numPlayers: number
) => {
  const playerID = await cookieUserID();
  await acquireCasualLock(raceID);
  const race = await getCasualRace(raceID);
  if (numPlayers > race.maxRacePlayers || numPlayers < 1) {
    await releaseCasualLock(raceID);
    throw Error(
      `Number of Players: ${numPlayers} is not between the accepted values 1-${race.maxRacePlayers}`
    );
  }
  const userInRace = race.players.some(
    (p) => p.player._id.toString() === playerID
  );
  if (!userInRace) {
    await releaseCasualLock(raceID);
    throw Error('Cannot send a report for a race that you are not in');
  }
  const newReport: Report = {
    playerID,
    timestamp: new Date(),
    numPlayers,
    status: 'new',
  };
  race.playersReports.push(newReport);
  race.neededReports = race.neededReports.filter(
    (r) => r.playerID !== playerID
  );
  const raceKey = genRaceKey(raceID);
  await client.set(raceKey, superJSON.stringify(race), { EX: TTL_SECONDS });
  await releaseCasualLock(raceID);
};
