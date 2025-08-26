import { MongoClient, Db } from 'mongodb';
import { mongoConfig } from './mongoConfig';

let _connection: MongoClient | null = null;
let _db: Db | null = null;

export const dbConnection = async () => {
  if (!_connection) {
    if (!mongoConfig.serverUrl) {
      throw new Error('Local variable MONGODB_URI is not defined!');
    }
    _connection = await MongoClient.connect(mongoConfig.serverUrl);
    _db = _connection.db(mongoConfig.database);
  }

  if (!_db) {
    throw new Error('Database Connection failed to initialize');
  }

  return _db;
};

export const getMongoClient = async () => {
  if (!_connection) {
    await dbConnection();
  }

  if (!_connection) {
    throw new Error('MongoClient failed to initialize!');
  }

  return _connection;
};

export const closeConnection = async () => {
  if (_connection) {
    await _connection.close;
    _connection = null;
    _db = null;
  }
};
