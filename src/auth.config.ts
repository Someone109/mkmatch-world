import type { NextAuthConfig } from 'next-auth';
import Discord from 'next-auth/providers/discord';
import Google from 'next-auth/providers/google';
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';
import Credentials from 'next-auth/providers/credentials';
import Twitter from 'next-auth/providers/twitter';
import { faker } from '@faker-js/faker';

function generateRandomMongoDBId() {
  const hexChars = '0123456789abcdef';
  let objectId = '';
  for (let i = 0; i < 24; i++) {
    objectId += hexChars[Math.floor(Math.random() * 16)];
  }
  return objectId;
}

const providers = [
  Google,
  //manually initialize the secrets for Microsoft cause for some reason it throws a fit in the provider mapping if you don't do that...
  MicrosoftEntraID({
    clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
    clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
    issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
  }),
  Twitter,
  Discord,
  //Credentials login only allowed during dev mode
  Credentials({
    credentials: {
      // email: {},
      // password: {},
    },
    //TODO: Remove before production
    authorize: async () => {
      const user = {
        id: generateRandomMongoDBId(),
        name: faker.person.fullName(),
        email: faker.internet.email(),
        image: faker.image.avatar(),
      };

      console.log('[DEV LOGIN]', user);
      return user;
    },
  }),
];

//Only allow dev sign during dev mode
if (process.env.NODE_ENV !== 'development') {
  providers.pop();
}

export default {
  providers,
} satisfies NextAuthConfig;
