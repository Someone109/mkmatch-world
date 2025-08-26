import { MongoDBAdapter } from '@auth/mongodb-adapter';
import NextAuth from 'next-auth';
import { getMongoClient } from './lib/MongoDB/mongoConnection';
import authConfig from './auth.config';
import { isUserBanned } from './lib/MongoDB/bannedUser';
import { cookieUserID } from './lib/helper';
import { OAuthConfig, OAuthUserConfig, Provider } from 'next-auth/providers';
import { ObjectId } from 'mongodb';

const client = getMongoClient();

const forceObjectID = (id: string) => {
  try {
    return new ObjectId(id).toString();
  } catch {
    return new ObjectId().toString();
  }
};

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: MongoDBAdapter(client),
  session: { strategy: 'jwt' },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
    //callback for checking if a user is banned when logging in
    async signIn({ user }) {
      if (!user.id) {
        throw new Error('User ID object not found in SignIn Callback!');
      }
      //check if the user is banned
      const isBanned = await isUserBanned(user.id);
      if (isBanned) {
        throw new Error('User is Banned!');
      }
      //create the user's userID cookie
      await cookieUserID(user.id);
      return true;
    },
  },
  pages: {
    signIn: '/login',
  },
});

function isOAuthProvider(
  fn: unknown
): fn is (
  config?: OAuthUserConfig<Record<string, unknown>>
) => OAuthConfig<Record<string, unknown>> {
  return typeof fn === 'function';
}

export const providerMap = authConfig.providers
  .map((provider: Provider) => {
    if ('id' in provider && 'name' in provider) {
      return { id: provider.id, name: provider.name };
    }
    if (isOAuthProvider(provider)) {
      try {
        const providerData = provider();
        return { id: providerData.id, name: providerData.name };
      } catch (err) {
        console.log('Error: ' + (err instanceof Error ? err.message : ''));
        return null;
      }
    }
    return null; //skip if not recognized
  })
  .filter(
    (provider): provider is { id: string; name: string } =>
      !!provider && provider.id !== 'credentials'
  );
