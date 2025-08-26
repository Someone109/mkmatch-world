import { z } from 'zod';
import { raceHistory, userCollection, validObjectID } from './MongoCollection';
import { ObjectId } from 'mongodb';
import { formatZodError } from '../helper';

//Username Schema
const usernameSchema = z
  .string()
  .min(3, { message: 'Username must be at least 3 characters' })
  .max(20, { message: 'Username must be at most 20 characters' })
  .regex(/^[a-zA-Z0-9]+$/, {
    message: 'Username must be alphanumeric with no spaces',
  });

//userProfileSchema
const profileSchema = z.object({
  _id: z.string().refine((val) => ObjectId.isValid(val), {
    message: 'Invalid MongoDB ObjectID',
  }),

  username: usernameSchema,

  name: z
    .string()
    .min(3, { message: 'Name must be at least 3 characters' })
    .max(20, { message: 'Name must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9 ]+$/, {
      message: 'Name can contain letters, numbers, and spaces only',
    }),

  pfpUrl: z
    .string()
    .url({ message: 'Profile picture URL must be a valid URL' }),
});

export type UserProfile = {
  _id: string | ObjectId;
  username: string;
  name: string;
  pfpUrl: string;
  rank: number;
};

//create new User in mongodb database
export const createUser = async (newUser: UserProfile) => {
  //start every user with a rank of 1000
  const zodValid = profileSchema.safeParse(newUser);
  if (!zodValid.success) {
    throw Error(formatZodError(zodValid.error));
  }
  const insertUser = {
    ...newUser,
    _id: new ObjectId(newUser._id),
    //start every user with a rank of 1000
  };
  const [collection, raceHistoryCollection] = await Promise.all([
    userCollection(),
    raceHistory(),
  ]);
  const createUserPromise = collection.insertOne(insertUser);
  const createRaceHistoryPromise = await raceHistoryCollection.insertOne({
    _id: insertUser._id,
    history: [],
  });
  const [insertResponse, raceHistoryResponse] = await Promise.all([
    createUserPromise,
    createRaceHistoryPromise,
  ]);
  if (!insertResponse.acknowledged || !insertResponse.insertedId)
    throw Error(
      `Database Error: User ${newUser.name} failed to create an account`
    );
  if (!raceHistoryResponse.acknowledged || !raceHistoryResponse.insertedId) {
    throw Error(
      `Database Error: Failed to create race history for ${newUser.name}`
    );
  }
  return newUser;
};

//get a user by their id
export const getUser = async (userId: string) => {
  validObjectID(userId);
  const collection = await userCollection();
  const user = await collection.findOne<UserProfile>({
    _id: new ObjectId(userId),
  });
  if (!user) throw Error(`Could not find user with id: ${userId}`);
  const foundUser = {
    ...user,
    _id: user?._id.toString(),
  };
  return foundUser;
};

export const doesUserIdExist = async (userId: string) => {
  validObjectID(userId);
  const collection = await userCollection();
  const user = await collection.findOne({ _id: new ObjectId(userId) });
  return user !== null;
};

export const getUsersByUsername = async (userName: string) => {
  const zodValid = usernameSchema.safeParse(userName);
  if (!zodValid.success) {
    throw Error(formatZodError(zodValid.error));
  }
  const collection = await userCollection();
  const foundUser = await collection.find({
    username: {
      $regex: `^${userName}$`,
      $options: 'i',
    },
  });
  return foundUser.toArray();
};

export const deleteUser = async (userId: string) => {
  validObjectID(userId);
  const collection = await userCollection();
  const deleted = await collection.findOneAndDelete({
    _id: new ObjectId(userId),
  });
  const raceHistoryCollection = await raceHistory();
  await raceHistoryCollection.findOneAndDelete({ _id: new ObjectId(userId) });
  if (!deleted) throw Error(`Could not delete User with ID: ${userId}!`);
  const deletedUser = {
    ...deleted,
    _id: deleted._id.toString(),
  };
  return deletedUser;
};

export const editUser = async (user: UserProfile) => {
  validObjectID(user._id.toString());
  if (!doesUserIdExist(user._id.toString())) {
    throw Error("Cannot edit a user that doesn't exist!");
  }
  const collection = await userCollection();
  const updated = await collection.findOneAndReplace(
    { _id: new ObjectId(user._id) },
    {
      username: user.username,
      name: user.name,
      pfpUrl: user.pfpUrl,
      rank: user.rank,
    }
  );
  return updated;
};

export const getRankArrayAllUsers = async (): Promise<UserProfile[]> => {
  const collection = await userCollection();
  const users = await collection.find().toArray();
  users.sort((a, b) => a.rank - b.rank);
  return users.map((user) => ({
    _id: user._id.toString(),
    username: user.username,
    name: user.name,
    pfpUrl: user.pfpUrl,
    rank: user.rank,
  }));
};
