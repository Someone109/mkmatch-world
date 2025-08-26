import { Collection, ObjectId } from 'mongodb';
import { dbConnection } from './mongoConnection';

const getCollectionFn = (collection: string) => {
  let _col: Collection | null = null;

  return async () => {
    if (!_col) {
      const db = await dbConnection();
      _col = await db.collection(collection);
    }

    return _col;
  };
};

export const validObjectID = (id: string) => {
  if (ObjectId.isValid(id)) {
    return true;
  }
  throw new Error(`${id} is not a valid MongoDB object ID!`);
};

// export used collections
export const userCollection = getCollectionFn('user');
export const reportCollection = getCollectionFn('userReport');
export const bannedUsersCollection = getCollectionFn('bannedUsers');
export const raceHistory = getCollectionFn('raceHistory');
/*Other Collections go here!*/
