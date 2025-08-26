'use client';
import { Button } from './button';
import { cn } from '@/lib/utils';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';

export default function MarioButton({
  className,
  children,
  disabled,
  loading,
  imageSrc,
  onClick,
  linkButton,
  ...rest
}: React.ComponentProps<'button'> & {
  loading?: boolean;
  imageSrc?: string;
  linkButton?: boolean;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  if (loading) {
    disabled = true;
  }

  const handleDivClick = () => {
    if (navigator.vibrate) {
      if (disabled) navigator.vibrate([100, 50, 80]);
      else navigator.vibrate([50, 100, 50]);
    }

    if (disabled) {
      // Trigger shake animation
      setIsShaking(true);
      // Reset animation after it completes
      setTimeout(() => setIsShaking(false), 600);
    } else {
      console.log(buttonRef.current);
      buttonRef.current?.click();
    }
  };

  return (
    <>
      <style jsx>{`
        @keyframes shake {
          0% {
            transform: translateX(0);
          }
          10% {
            transform: translateX(-8px);
          }
          20% {
            transform: translateX(8px);
          }
          30% {
            transform: translateX(-6px);
          }
          40% {
            transform: translateX(6px);
          }
          50% {
            transform: translateX(-4px);
          }
          60% {
            transform: translateX(4px);
          }
          70% {
            transform: translateX(-2px);
          }
          80% {
            transform: translateX(2px);
          }
          90% {
            transform: translateX(-1px);
          }
          100% {
            transform: translateX(0);
          }
        }

        @keyframes cursorPulse {
          0% {
            transform: translate(0, 0);
            opacity: 0.7;
          }
          50% {
            transform: translate(4px, -4px);
            opacity: 1;
          }
          100% {
            transform: translate(0, 0);
            opacity: 0.7;
          }
        }

        .shake-animation {
          animation: shake 0.6s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        .cursor-pulse-animation {
          animation: cursorPulse 1s ease-in-out infinite;
        }

        .filled-cursor {
          filter: brightness(0) saturate(100%) invert(27%) sepia(51%)
            saturate(2878%) hue-rotate(346deg) brightness(104%) contrast(97%);
        }
      `}</style>
      <div
        onClick={handleDivClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          'cursor-pointer flex items-center justify-center rounded-full border-2 px-2 shadow-lg transition-all duration-150 transform relative',
          disabled
            ? 'bg-gray-400 text-gray-700'
            : 'bg-gradient-to-b from-red-400 to-red-600 text-white hover:from-red-500 hover:to-red-700 active:scale-85 hover:scale-105',
          isShaking && 'shake-animation',
          linkButton &&
            'bg-gradient-to-b from-transparent to-transparent text-gray-800 hover:text-gray-900 border-0 shadow-none hover:from-blue-400 hover:to-blue-600 active:from-blue-400 active:to-blue-600 active:scale-85 hover:scale-105 hover:underline',
          linkButton &&
            isHovered &&
            'bg-gradient-to-b from-blue-400 to-blue-600',
          className
        )}
      >
        {isHovered && !disabled && (
          <div className='absolute -bottom-2 -left-2 z-20 cursor-pulse-animation'>
            <Image
              src='/icons/cursor-alt-svgrepo-com.svg'
              height={20}
              width={20}
              alt='Cursor Icon'
              className='scale-x-[-1] filled-cursor '
            />
          </div>
        )}
        <div
          className={cn(
            linkButton
              ? 'hover:[absolute left-2 w-3 h-3 rounded-full bg-white shadow-md]'
              : 'absolute left-2 w-3 h-3 rounded-full bg-white shadow-md',
            !isHovered && linkButton ? 'bg-transparent' : ''
          )}
        />
        {/* Loading image with left-to-right motion */}
        {loading && (
          <div className='absolute inset-0 overflow-hidden pointer-events-none'>
            <motion.div
              className='absolute inset-0 flex items-center justify-start pointer-events-none'
              initial={{ x: 0 }}
              animate={{ x: 'calc(100%)' }}
              transition={{
                duration: 1.0,
                repeat: Infinity,
                ease: 'easeOut',
                repeatDelay: 0,
              }}
            >
              <Image
                src={'/icons/mario-kart-tour-svgrepo-com.svg'}
                height={20}
                width={20}
                alt='Loading Icon'
              />
            </motion.div>
          </div>
        )}
        <Button
          ref={buttonRef}
          variant='none'
          disabled={disabled || loading}
          onClick={onClick}
          className={cn(
            'rounded-full font-bold px-4 py-2 transition-all duration-150',
            disabled || loading ? 'cursor-not-allowed' : ''
          )}
          {...rest}
        >
          {loading ? 'Loading...' : children}
          {/* Custom image when not loading */}
          {!loading && imageSrc && (
            <div>
              <Image src={imageSrc} height={20} width={20} alt='Button Icon' />
            </div>
          )}
        </Button>
        <div
          className={cn(
            linkButton
              ? 'hover:[right-2 w-3 h-3 rounded-full bg-white shadow-md]'
              : 'absolute right-2 w-3 h-3 rounded-full bg-white shadow-md',
            !isHovered && linkButton ? 'bg-transparent' : ''
          )}
        />
      </div>
    </>
  );
}
