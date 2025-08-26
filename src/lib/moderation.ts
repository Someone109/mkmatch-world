import OpenAI from 'openai';
import { redisClient } from './redis/redisConnect';
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';

let badWordsFilter: RegExpMatcher | undefined = undefined;

const getFilter = () => {
  if (badWordsFilter) return badWordsFilter;
  const filter = new RegExpMatcher({
    ...englishDataset.build(),
    ...englishRecommendedTransformers,
  });
  badWordsFilter = filter;
  return badWordsFilter;
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? '',
});

export const getCacheKey = (input: string) => `cache:${input}`;

export const imageAndNameOk = async (imageURL: string, name: string) => {
  //attempt to get cached result
  const cachedResult = await redisClient.get(getCacheKey(imageURL));
  if (cachedResult) {
    if (cachedResult === 'false') {
      return false;
    }
    return await nameOk(name);
  }
  const filter = getFilter();
  if (filter.hasMatch(name)) {
    redisClient.set(getCacheKey(name), 'false');
    return false;
  }
  try {
    const result = await openai.moderations.create({
      model: 'omni-moderation-latest',
      input: [
        {
          type: 'image_url',
          image_url: {
            url: imageURL,
          },
        },
      ],
    });
    const isOk = !result.results[0].flagged;
    redisClient.set(getCacheKey(imageURL), String(isOk));
    return await nameOk(name);
  } catch {
    //fail gracefully, and allow all through if there is an API error
    return true;
  }
};

export const nameOk = async (name: string) => {
  const cachedResult = await redisClient.get(getCacheKey(name));
  if (cachedResult) {
    return cachedResult === 'true';
  }
  const filter = getFilter();
  if (filter.hasMatch(name)) {
    redisClient.set(getCacheKey(name), 'false');
    return false;
  }
  try {
    const result = await openai.moderations.create({
      model: 'omni-moderation-latest',
      input: name,
    });
    const isOk = !result.results[0].flagged;
    redisClient.set(getCacheKey(name), String(isOk));
    return isOk;
  } catch {
    //fail gracefully, and allow all through if there is an API error
    return true;
  }
};
