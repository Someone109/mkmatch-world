'use client';
import { AnimatedCircularProgressBar } from '@/components/magicui/animated-circular-progress-bar';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { CasualRaceSchema } from '@/lib/redis/casualRace';
import { ConfirmDialog } from '@/components/confirmDialog';
import { leaveCasualRaceAction } from './actions';
import { reportCodeInvalid } from '../joining/[raceCode]/actions';
import MarioButton from '@/components/ui/marioButton';
import { insertDashInMiddle } from '@/lib/clientHelpers';

export default function RaceHeader({
  race,
  raceCode,
  status,
  error,
  isLoading,
  className,
}: {
  race: CasualRaceSchema | null;
  raceCode: string;
  status: string | null;
  error: Error | null;
  isLoading: boolean;
  className?: string;
}) {
  const playersJoined = race?.playerNum ?? 1;
  const maxPlayers = race?.maxRacePlayers ?? 12;

  if (isLoading) {
    console.log(
      `RaceHeader Component is loading the number of players in Race: ${raceCode}`
    );
  }

  if (error) {
    console.log(
      `Race Header component encountered an error when attempting to load data about race: ${raceCode} with status ${status}`
    );
  }

  //Animate the Player Gauge
  const [value, setValue] = useState(1);
  useEffect(() => {
    if (!playersJoined) return;
    if (value !== playersJoined) setValue(playersJoined);
    if (value === playersJoined) return;
  }, [playersJoined, value]);

  return (
    <motion.div
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        type: 'spring',
        stiffness: 600,
        damping: 30,
        velocity: -3,
      }}
      className='flex px-5 m-5 justify-center'
    >
      <div className='w-full sm:max-w-4xl relative shadow-xl p-5 backdrop-blur-md bg-white/20 rounded-[51px]'>
        <div
          className={cn(
            'sm:px-20 max-sm:px-10 py-6 sm:p-6 w-20p sm:max-w-4xl mx-auto flex flex-col sm:flex-row sm:justify-between sm:items-center gap-8 rounded-[48px] border-[5px] border-black',
            className
          )}
        >
          {/* Left Section: Race Code */}
          <div className='flex flex-col items-center justify-center gap-2 min-w-[120px]'>
            <div className='text-lg font-medium text-muted-foreground'>
              Race Code
            </div>
            <div className='text-lg font-bold tracking-wide'>
              {race?.raceCode
                ? insertDashInMiddle(race.raceCode)
                : 'Loading...'}
            </div>
            {/* Mobile only buttons*/}
            <div className='flex flex-col gap-2 items-stretch sm:hidden mt-4 w-full'>
              <ConfirmDialog
                trigger={
                  <MarioButton imageSrc='/icons/login-2-svgrepo-com.svg'>
                    Leave Race
                  </MarioButton>
                }
                title='Leave Race?'
                description='Are you sure you want to leave this race? You will be redirected to a new race.'
                raceCode={raceCode}
                formAction={leaveCasualRaceAction}
              />
              <ConfirmDialog
                trigger={
                  <MarioButton
                    imageSrc='/icons/warning-circle-svgrepo-com.svg'
                    className='from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700'
                  >
                    Report Issue
                  </MarioButton>
                }
                title='Report Incorrect Settings?'
                description='Do you want to report incorrect settings for this race?'
                raceCode={raceCode}
                formAction={reportCodeInvalid}
              />
            </div>
          </div>

          {/* Middle Section: Player Gauge */}
          <div className='flex flex-col gap-2 items-center text-center'>
            <div className='text-sm font-medium'>Players</div>
            <AnimatedCircularProgressBar
              max={maxPlayers}
              min={1}
              value={value}
              gaugePrimaryColor='rgb(79 70 229)'
              gaugeSecondaryColor='rgba(0, 0, 0, 0.1)'
            />
          </div>

          {/* Desktop-only Buttons */}
          <div className='flex flex-col gap-2 items-stretch max-sm:hidden'>
            <ConfirmDialog
              trigger={
                <MarioButton
                  imageSrc='/icons/login-2-svgrepo-com.svg'
                  className='w-50'
                >
                  Leave Race
                </MarioButton>
              }
              title='Leave Race?'
              description='Are you sure you want to leave this race? You will be redirected to a new race.'
              raceCode={raceCode}
              formAction={leaveCasualRaceAction}
            />
            <ConfirmDialog
              trigger={
                <MarioButton
                  imageSrc='/icons/warning-circle-svgrepo-com.svg'
                  className='from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700'
                >
                  Report Issue
                </MarioButton>
              }
              title='Report Incorrect Settings?'
              description='Do you want to report incorrect settings for this race?'
              raceCode={raceCode}
              formAction={reportCodeInvalid}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
