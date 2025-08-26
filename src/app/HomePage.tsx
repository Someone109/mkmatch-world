'use client';
import { motion } from 'framer-motion';

import Image from 'next/image';
import { TypingAnimation } from '@/components/magicui/typing-animation';
import Link from 'next/link';
import { AnimatedJoinButton } from '../components/ui/AnimatedJoinButton';
import constValues from '@/lib/constVals';

export default function HomePage() {
  return (
    <div className='relative min-h-screen w-full'>
      {/* Fixed background gradient for navbar and page */}
      <div className='fixed inset-0 -z-10 overflow-hidden'>
        <Image
          src={'/heroImages/homebg.png'}
          alt='HomePage Background'
          fill
          className='object-cover transform scale-105 filter blur-xs'
          priority
        />
      </div>
      <main className='min-h-screen flex flex-col items-center py-12'>
        {/* Animated Banner */}
        <section className='w-full flex flex-col items-center justify-center mb-12'>
          <div className='text-5xl md:text-7xl font-extrabold text-[#e0e0e0] mb-4 drop-shadow-lg'>
            <motion.div
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <h1>
                <TypingAnimation className='text-center'>
                  Nintendo doesn&apos;t care. We do.
                </TypingAnimation>
              </h1>
            </motion.div>
          </div>

          <motion.div
            className='text-lg md:text-2xl text-[#b0b0c3] max-w-xl text-center'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.7 }}
          >
            <p className='mb-4'>
              <span className='font-semibold text-[#e0e0e0]'>
                Mkmatch.world
              </span>{' '}
              is a community-run website that lets you connect with Mario Kart
              World players across the globe and join their games.
            </p>
            <p className='text-red-500 text-sm'>
              This site is still in beta. Development is still ongoing and a
              full release is planned in mid-September. Casual Races should be
              mostly functional, however Ranked Races are still in development
              and may not work as intended.
            </p>
            <div className='flex justify-center mt-8'>
              <AnimatedJoinButton />
            </div>
          </motion.div>
        </section>
        {/* Animated Cards Section */}
        <section className='w-full flex flex-col items-center justify-center px-2 md:px-0'>
          <motion.div
            className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl w-full'
            initial='hidden'
            animate='visible'
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: 0.15,
                },
              },
            }}
          >
            {/* Card 1 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Why was this website created?
              </h2>
              <p className='text-gray-800 text-center'>
                I created this website, since I saw the amount of controversy
                online about the intermissions tracks in Mario Kart World and
                how much the community despised them. Since of the 3 course fun
                filled tracks of previous games, there are now long stretches of
                boring straight lines. There were previous solutions to this
                problem, such as sharing the race codes on the Mario Kart World
                Discord, but they were not very user friendly and required a lot
                of manual work. I wanted to create a website that would automate
                this process and make it easier for players to find and join
                races around the world.
              </p>
              <p className='text-gray-800 text-center'>
                Want to learn more about me?{' '}
                <Link href={'/about'} className='underline' target='_blank'>
                  Click here!
                </Link>
              </p>
              <div className='w-full flex justify-center pt-5'>
                <div className='relative w-full max-w-[350px] aspect-[1.2/1]'>
                  <Image
                    src='/heroImages/mkmap.jpeg'
                    alt='Mario Kart World Map'
                    fill
                    className='object-contain rounded-xl'
                    sizes='(max-width: 768px) 90vw, 350px'
                  />
                </div>
              </div>
            </motion.div>

            {/* Card 2 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Join a Casual Race - No Account required
              </h2>
              <p className='text-gray-800 text-center mb-4'>
                You can join a casual race, and we&apos;ll search for empty
                lobbies around the globe. As people leave/enter the lobby the
                amount of players is automatically updated. We&apos;ll ask
                occasionally questions about the amount of people in the lobby
                so we can keep track of people who aren&apos;t using the
                website.
              </p>
              <div className='w-full flex justify-center'>
                <div className='relative w-full max-w-[350px] aspect-[1.2/1]'>
                  <Image
                    src='/heroImages/CasualNumPlayers.png'
                    alt='Number of people in a casual race question'
                    fill
                    className='object-contain rounded-xl'
                    sizes='(max-width: 768px) 90vw, 350px'
                  />
                </div>
              </div>
            </motion.div>

            {/* Card 3 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Create an account
              </h2>
              <p className='text-gray-800 text-center mb-4'>
                Login with your social media account, and create and customize
                your profile. You can upload your own profile picture, so you
                can be easily recognized!
              </p>
              <div className='w-full flex justify-center'>
                <div className='relative w-full max-w-[350px] aspect-[1.2/1]'>
                  <Image
                    src='/heroImages/createAccount.png'
                    alt='Profile Page Creation'
                    fill
                    className='object-contain rounded-xl'
                    sizes='(max-width: 768px) 90vw, 350px'
                  />
                </div>
              </div>
            </motion.div>

            {/* Card 4 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Join a Ranked Race
              </h2>
              <p className='text-gray-800 text-center'>
                Join a ranked race to compete with other players. After a race
                in game ends, click the race ended button to let us know!
                We&apos;ll then ask what place 3 other players came in, and
                adjust your ranking accordingly.
                <p className='text-red-500'>
                  Ranked Races are still in beta, and are still in development
                </p>
              </p>
            </motion.div>

            {/* Card 5 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Global Leaderboard
              </h2>
              <p className='text-gray-800 text-center'>
                View a Global Leaderboard of the top ranking players and compete
                to get on it!
              </p>
            </motion.div>

            {/* Card 6 */}
            <motion.div
              className='bg-white/50 backdrop-blur-md rounded-2xl shadow-xl p-6 flex flex-col self-start hover:scale-[1.03] transition-transform duration-300'
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <h2 className='text-2xl font-bold mb-2 text-gray-900'>
                Full open source
              </h2>
              <p className='text-gray-800 text-center'>
                This website is full open source and available on Github{' '}
                <Link href={constValues.githubURL} className='underline'>
                  here
                </Link>
                . Feel free to contribute or host your own version of the
                website!
              </p>
            </motion.div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
