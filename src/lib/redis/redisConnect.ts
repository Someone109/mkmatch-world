import { createClient } from 'redis';

let client: undefined | ReturnType<typeof createClient> = undefined;

const getRedisClient = async () => {
  if (client) return client;
  const newClient = createClient();
  newClient.on('error', (err) => console.log('Redis Client Error', err));
  await newClient.connect();
  client = newClient;
  return getRedisClient();
};

export const redisClient = await getRedisClient();
