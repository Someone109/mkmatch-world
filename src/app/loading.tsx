'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';

export default function Loading() {
  return (
    <div>
      <div className='flex flex-col items-center justify-center min-h-screen h-full'>
        <motion.div
          animate={{
            rotate: [0, 360],
            y: [0, -10, 0], // bounce up and down
          }}
          transition={{
            repeat: Infinity,
            repeatType: 'loop',
            duration: 1,
            ease: 'easeInOut',
          }}
        >
          <Image
            src='/icons/free-tire-svgrepo-com.svg'
            width={40}
            height={40}
            alt='tire image'
          />
        </motion.div>
        <p className='text-center mt-2 text-black'>Revving engine...</p>
      </div>
    </div>
  );
}
