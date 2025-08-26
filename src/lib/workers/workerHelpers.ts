import SuperJSON from 'superjson';
import { CasualRaceSchema } from '../redis/casualRace';
import { redisClient } from '../redis/redisConnect';
import { RankedRaceSchema } from '../redis/rankedRace';
import { userCollection } from '../MongoDB/MongoCollection';
import { ObjectId } from 'mongodb';

export function getRandomElementWorker<T>(arr: T[]): T {
  const index = Math.floor(Math.random() * arr.length);
  return arr[index];
}

export function isFirstDateGreater(
  date1: Date,
  date2: Date,
  thresholdInSeconds: number
): boolean {
  const diffInSeconds = (date1.getTime() - date2.getTime()) / 1000;
  return diffInSeconds > thresholdInSeconds;
}

export function isFirstDateLesser(
  date1: Date,
  date2: Date,
  thresholdInSeconds: number
): boolean {
  return !isFirstDateGreater(date1, date2, thresholdInSeconds);
}

export const getCasualRace = async (raceID: string) => {
  const foundRaceString = await redisClient.get(raceID);
  if (!foundRaceString) {
    throw Error(`Race with ID: ${raceID} does not exist!`);
  }
  const foundRace: CasualRaceSchema = SuperJSON.parse(foundRaceString);
  return foundRace;
};

export const acquireCasualLockWorker = async (raceID: string) => {
  const lockKey = `lock:${raceID}`;
  const lockAcquired = await redisClient.set(lockKey, 'locked', {
    NX: true,
    PX: 500,
  });

  if (!lockAcquired) {
    //if the lock wasn't acquired try again in 10ms
    await new Promise((resolve) => setTimeout(resolve, 10));
    await acquireCasualLockWorker(raceID);
  }
};

export const releaseCasualLockWorker = async (raceID: string) => {
  await redisClient.del(`lock:${raceID}`);
};

export const acquireRankedLock = async (raceID: string) => {
  const lockKey = `lock:${raceID}`;
  const lockAcquired = await redisClient.set(lockKey, 'locked', {
    NX: true,
    PX: 500,
  });

  if (!lockAcquired) {
    //if the lock wasn't acquired try again in 10ms
    await new Promise((resolve) => setTimeout(resolve, 10));
    await acquireRankedLock(raceID);
  }
};

export const releaseRankedLock = async (raceID: string) => {
  redisClient.del(`lock:${raceID}`);
};

export const getRankedRace = async (raceID: string) => {
  const foundRaceString = await redisClient.get(raceID);
  if (!foundRaceString) {
    throw Error(`Race with ID: ${raceID} does not exist!`);
  }
  const foundRace: RankedRaceSchema = SuperJSON.parse(foundRaceString);
  return foundRace;
};

export const batchUpdateRank = async (
  updates: { userId: string; newRank: number }[]
) => {
  const collection = await userCollection();
  const bulkOps = updates.map(({ userId, newRank }) => ({
    updateOne: {
      filter: { _id: new ObjectId(userId) },
      update: { $set: { rank: newRank } },
    },
  }));
  const result = await collection.bulkWrite(bulkOps);
  return result;
};
