import React from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils'; // Optional: if you're using a className merge utility

interface CardProps {
  className?: string;
  children?: ReactNode;
}

export default function FrostedGlassCard({ className, children }: CardProps) {
  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div className='w-fit mx-4 max-w-2xl rounded-[60px] bg-white/40 backdrop-blur-lg p-5 shadow-xl flex flex-col items-center'>
        <div className='w-full text-center max-w-md mx-auto space-y-6 p-6 shadow-sm rounded-[48px] border-[5px] border-black'>
          {children}
        </div>
      </div>
    </div>
  );
}
