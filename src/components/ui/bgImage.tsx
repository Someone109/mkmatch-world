import { getBgImages, getRandomElement } from '@/lib/helper';
import { ReactNode } from 'react';
import Image from 'next/image';

export default function BgImage({ children }: { children: ReactNode }) {
  const bgImages = getBgImages();
  const randomImage = getRandomElement(bgImages);

  return (
    <div className='relative w-full'>
      <div className='fixed inset-0 -z-10 overflow-hidden'>
        <Image
          src={randomImage}
          alt='Background'
          fill
          className='object-cover transform scale-105 filter blur-sm'
          priority
        />
      </div>

      {/* Foreground content */}
      <div className='relative z-0'>{children}</div>
    </div>
  );
}
