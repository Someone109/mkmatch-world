'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function AnimatedJoinButton() {
  const [isHovered, setIsHovered] = useState(false);

  // Animation variants
  const loopVariants = {
    animate: {
      scale: [1, 1.08, 1],
      boxShadow: [
        '0 0 16px 2px #7f5fff',
        '0 0 32px 8px #a259ff',
        '0 0 16px 2px #7f5fff',
      ],
      transition: {
        duration: 2.2,
        repeat: Infinity,
        repeatType: 'loop' as const,
      },
    },
    stop: {
      scale: 1.12,
      boxShadow: '0 0 48px 12px #a259ff',
      transition: { duration: 0.25 },
    },
  };

  return (
    <motion.div
      className='w-fit inline-block rounded-md overflow-hidden ring-2 ring-purple-400/60 bg-gradient-to-r from-blue-500 to-purple-600'
      style={{
        transform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
        willChange: 'transform, box-shadow',
      }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      animate={isHovered ? 'stop' : 'animate'}
      variants={loopVariants}
      whileTap={{ scale: 0.97 }}
    >
      <Link href={'/join'}>
        <Button className='text-white px-8 py-4 text-xl font-bold bg-transparent shadow-none bg-gradient-to-r from-blue-500 to-purple-600'>
          Join a Game Now!
        </Button>
      </Link>
    </motion.div>
  );
}
