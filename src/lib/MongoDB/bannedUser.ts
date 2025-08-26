/* Checks if a user is banned */

import { ObjectId } from 'mongodb';
import { bannedUsersCollection, validObjectID } from './MongoCollection';

//returns true if a user is banned
export const isUserBanned = async (id: string) => {
  id = id.replace(/-/g, ''); //remove dashes if any
  try {
    validObjectID(id);
  } catch {
    return false;
  }
  const collection = await bannedUsersCollection();
  const user = await collection.findOne({ _id: new ObjectId(id) });
  return user !== null;
};
