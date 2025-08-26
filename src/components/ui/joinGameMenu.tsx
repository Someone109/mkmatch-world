'use client';

import Link from 'next/link';
import { useState, useRef } from 'react';
import MarioButton from './marioButton';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function JoinGameMenu() {
  const [isHovered, setIsHovered] = useState(false);
  const hoverTimeout = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    hoverTimeout.current = setTimeout(() => setIsHovered(true), 100); // slight entry delay
  };

  const handleMouseLeave = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    hoverTimeout.current = setTimeout(() => setIsHovered(false), 300); // longer exit grace
  };

  return (
    <div
      className='relative inline-block'
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Link href='/join' className='bg-transparent'>
        <MarioButton linkButton>
          Join Game
          <ChevronDownIcon
            className={cn(
              'relative top-[1px] ml-1 size-3 transition duration-300',
              isHovered ? 'rotate-180' : ''
            )}
            aria-hidden='true'
          />
        </MarioButton>
      </Link>

      {isHovered && (
        <div className='absolute left-0 mt-2 w-40 bg-white border border-gray-200 rounded-2xl shadow-lg z-10'>
          <Link href='/join/casual' className='bg-transparent'>
            <MarioButton linkButton>Casual</MarioButton>
          </Link>
          <Link href='/join/ranked' className='bg-transparent'>
            <MarioButton linkButton>Ranked</MarioButton>
          </Link>
        </div>
      )}
    </div>
  );
}
