'use client';
import { getRankString } from '@/lib/clientHelpers';
import { UserProfile } from '@/lib/MongoDB/userDb';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Image from 'next/image';
import { useCookiesNext } from 'cookies-next';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// Vertical bar that represents a user
export function UserBar({ user }: { user: UserProfile }) {
  const username = user.username;
  const userRank = user.rank;
  const rankString = getRankString(userRank);
  const rankImage = `/icons/ranks/${rankString}.png`;
  const userPicture = user.pfpUrl;
  const userID = user._id;
  const cookies = useCookiesNext();

  const notAnon = user.name !== 'Anon';
  const [isUserSelf, setUserSelf] = useState(false);

  useEffect(() => {
    const localUserID = cookies.getCookie('localUserID');
    if (userID === localUserID) setUserSelf(true);
  }, [cookies, userID]);

  const userBarContent = (
    <>
      {/* Main User Bar */}
      <div className='flex items-center gap-3 bg-black/30 backdrop-blur-xl rounded-full border border-white/10 shadow-[inset_0_0_4px_rgba(255,255,255,0.1)] shadow-black/40 flex-1 px-4 py-2 cursor-pointer transition-all duration-200 hover:bg-black/20'>
        {/* User profile picture */}
        <Avatar className='w-8 h-8 flex-shrink-0 border-2 border-white/20'>
          <AvatarImage src={userPicture} alt={`${username}'s avatar`} />
          <AvatarFallback className='text-sm bg-slate-600 text-white font-semibold'>
            {username?.charAt(0)?.toUpperCase()}
          </AvatarFallback>
        </Avatar>

        {/* Username */}
        <span
          className={cn(
            'text-white font-semibold text-lg truncate flex-1',
            !isUserSelf && notAnon ? 'hover:underline' : ''
          )}
        >
          {username} {isUserSelf && ' (You)'}
        </span>

        {/* Rank Icon / Text */}
        {userRank !== -1 && (
          <div className='flex items-center gap-2 flex-shrink-0'>
            <div className='w-6 h-6 relative'>
              <Image
                src={rankImage}
                alt={`${rankString} rank`}
                width={24}
                height={24}
                className='object-contain'
              />
            </div>
            <span className='text-white font-bold text-base min-w-[1.5rem]'>
              {userRank}
            </span>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className='flex justify-center max-w-full'>
      {!isUserSelf && notAnon ? (
        <Link href={`/profile/${userID}`} target='_blank' className='flex-1'>
          {userBarContent}
        </Link>
      ) : (
        userBarContent
      )}
    </div>
  );
}
