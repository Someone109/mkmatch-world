import { redirect } from 'next/navigation';
import { signIn, providerMap } from '@/auth';
import { AuthError } from 'next-auth';
import FrostedGlassCard from '@/components/ui/frostedGlassCard';
import MarioButton from '@/components/ui/marioButton';
import Image from 'next/image';

const SIGNIN_ERROR_URL = '/error';

export default async function SignInPage(props: {
  searchParams: Promise<{ callbackUrl: string | undefined }>;
}) {
  const inDev = process.env.NODE_ENV === 'development';

  return (
    <FrostedGlassCard className='pt-10'>
      <h1>Select a Way to Login:</h1>
      <div className='flex flex-col gap-2 min-w-76'>
        {inDev && (
          <form
            action={async (formData) => {
              'use server';
              try {
                await signIn('credentials', formData);
                return redirect('/onboarding');
              } catch (error) {
                if (error instanceof AuthError) {
                  return redirect(`${SIGNIN_ERROR_URL}?error=${error.type}`);
                }
                throw error;
              }
            }}
          >
            <MarioButton
              type='submit'
              className='bg-gradient-to-r from-white to-gray-100 hover:from-gray-100 hover:to-gray-300 text-black'
            >
              Dev Login
            </MarioButton>
          </form>
        )}
        {Object.values(providerMap).map((provider) => (
          <form
            key={provider.id}
            action={async () => {
              'use server';
              try {
                await signIn(provider.id, {
                  redirectTo: (await props.searchParams)?.callbackUrl ?? '',
                });
              } catch (error) {
                if (error instanceof AuthError) {
                  return redirect(`${SIGNIN_ERROR_URL}?error=${error.type}`);
                }

                throw error;
              }
            }}
          >
            <MarioButton
              type='submit'
              className='bg-gradient-to-r from-white to-gray-100 hover:from-gray-100 hover:to-gray-300 text-black z-0'
            >
              <Image
                src={`/icons/signin/${
                  provider.name === 'Microsoft Entra ID'
                    ? 'Microsoft'
                    : provider.name
                }.svg`}
                height={15}
                width={15}
                alt={`Login with ${provider.name}`}
              ></Image>
              {/*No one knows what Microsoft Entra ID is so rename it to Microsoft so people actually get it*/}
              <span>
                {provider.name === 'Microsoft Entra ID'
                  ? 'Microsoft'
                  : provider.name}
              </span>
            </MarioButton>
          </form>
        ))}
      </div>
    </FrostedGlassCard>
  );
}
