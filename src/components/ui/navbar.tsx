import Link from 'next/link';

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu';
import { JoinGameMenu } from './joinGameMenu';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import MarioButton from './marioButton';
import { handleSignIn, handleSignOut, navBarSession } from '@/lib/auth-actions';
import MobileMenuToggle from './MobileMenuToggle';

export default async function Navbar() {
  const { session, pfpUrl, name } = await navBarSession();

  return (
    <>
      <div className='fixed top-0 left-0 w-full z-50'>
        <div className='mx-auto max-w-7xl px-4 py-3'>
          <div className='rounded-[48px] bg-white/40 backdrop-blur-lg border-[3px] border-black shadow-xl px-6 py-4 flex items-center justify-between'>
            {/* Desktop Navigation */}
            <div className='max-sm:hidden'>
              <NavigationMenu viewport={false}>
                <NavigationMenuList className='flex gap-2 items-center'>
                  <NavigationMenuItem>
                    <NavigationMenuLink asChild>
                      <Link href='/' className='bg-transparent'>
                        <MarioButton linkButton>Home</MarioButton>
                      </Link>
                    </NavigationMenuLink>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <JoinGameMenu />
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <NavigationMenuLink asChild>
                      <Link href='/leaderboard' className='bg-transparent'>
                        <MarioButton linkButton>Leaderboard</MarioButton>
                      </Link>
                    </NavigationMenuLink>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <NavigationMenuLink asChild>
                      <Link href='/about' className='bg-transparent'>
                        <MarioButton linkButton>About</MarioButton>
                      </Link>
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            {/* Mobile Burger Button */}
            <div className='sm:hidden'>
              <MobileMenuToggle></MobileMenuToggle>
            </div>

            {/* Auth Buttons */}
            {!session ? (
              <form action={handleSignIn}>
                <MarioButton
                  type='submit'
                  className='hover:from-blue-600 hover:to-blue-700 from-blue-500 to-blue-600'
                  imageSrc='/icons/login-2-svgrepo-com.svg'
                >
                  Login
                </MarioButton>
              </form>
            ) : (
              // </form>

              <div className='flex items-center gap-4'>
                <form action={handleSignOut}>
                  <MarioButton
                    type='submit'
                    className='hover:from-blue-600 hover:to-blue-700 from-blue-500 to-blue-600'
                  >
                    Sign out
                    <Image
                      src='/icons/login-2-svgrepo-com.svg'
                      height={15}
                      width={15}
                      className='scale-x-[-1]'
                      alt='Sign Out Image'
                    />
                  </MarioButton>
                </form>
                <Link href='/profile/me'>
                  <Avatar className='w-10 h-10 border border-gray-300 hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer'>
                    <AvatarImage src={pfpUrl} alt={name} />
                    <AvatarFallback>{name.charAt(0)}</AvatarFallback>
                  </Avatar>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
