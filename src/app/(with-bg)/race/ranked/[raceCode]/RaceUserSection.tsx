'use client';
import { UserBar } from '@/components/ui/userBar';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
} from '@/components/ui/alert-dialog';
import Link from 'next/link';
import { useCookiesNext } from 'cookies-next';
import MarioButton from '@/components/ui/marioButton';
import { AlertDialogTitle } from '@radix-ui/react-alert-dialog';
import { RankedRaceSchema } from '@/lib/redis/rankedRace';
import { cancelRaceEndedAction } from './actions';
import { ReportPlayerPosition } from './reportPlayerPosition';
import { formatDuration } from '@/lib/clientHelpers';
import { RankChangeDisplay } from './RankChangeDisplay';

// Type for storing player info
type UserInfo = {
  username: string;
  profilePicture?: string;
};

export default function RaceUserSection({
  race,
  error,
  status,
  isLoading,
}: {
  race: RankedRaceSchema | null;
  error: Error | null;
  status: string | null;
  isLoading: boolean;
}) {
  //set for all previous players
  const prevPlayersRef = useRef<Set<string>>(new Set());
  // Store player info by ID for notifications
  const playerInfoRef = useRef<Map<string, UserInfo>>(new Map());

  const currentPlayers = useMemo(() => race?.players || [], [race?.players]);

  const cookies = useCookiesNext();

  const [waitingForCancel, setWaitingForCancel] = useState(false);

  const localUserID = cookies.getCookie('localUserID');

  const needToReportPlayerPositions =
    race?.status === 'raceEnded' &&
    race.reportsNeeded.some((report) => report.playerID === localUserID);

  const waitingForMoreReports =
    race?.status === 'raceEnded' && !needToReportPlayerPositions;

  const [playerReportedRaceEnded, setPlayerReportedRaceEnded] = useState(false);

  useEffect(() => {
    if (race) {
      setPlayerReportedRaceEnded(
        race.raceEndedReports.some((report) => report.playerID === localUserID)
      );
    }
  }, [race, localUserID]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogContent, setDialogContent] = useState({
    title: '',
    description: '',
  });
  const raceEndedTime = race?.raceEndedTime?.getTime() ?? new Date().getTime();

  // State to keep track of elapsed time since race ended
  const [timeWaitingForAllReports, setTimeWaitingForAllReports] = useState(
    () => {
      return (new Date().getTime() - raceEndedTime) / 1000;
    }
  );

  useEffect(() => {
    if (!raceEndedTime) return;
    const interval = setInterval(() => {
      setTimeWaitingForAllReports(
        (new Date().getTime() - raceEndedTime) / 1000
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [raceEndedTime]);
  useEffect(() => {
    if (error && Number(status) === 403) {
      setIsDialogOpen(true);
      setDialogContent({
        title: 'Timed out!',
        description:
          'Your device was disconnected from the server for more 30 seconds, and was automatically removed from the race! You can choose to join a new race, or go home.',
      });
    }
    if (race?.status === 'hostClosed') {
      setIsDialogOpen(true);
      setDialogContent({
        title: 'Host left the race!',
        description:
          'This lobby was automatically closed, since the host has left the race',
      });
    }
    if (race?.status === 'reportClosed') {
      setIsDialogOpen(true);
      setDialogContent({
        title: 'Invalid Race!',
        description:
          'This lobby was automatically closed, since there were too many reports of the race settings/code being incorrect',
      });
    }
  }, [error, race?.status, status]);

  // Track player joins/leaves and show notifications
  useEffect(() => {
    if (!currentPlayers.length) return;

    const currentPlayerIds = new Set(
      currentPlayers.map((p) => p.player._id.toString())
    );

    // Update player info cache with current players
    currentPlayers.forEach((p) => {
      const playerId = p.player._id.toString();
      playerInfoRef.current.set(playerId, {
        username: p.player.username,
        profilePicture: p.player.pfpUrl,
      });
    });

    // Check for new players
    currentPlayerIds.forEach((playerId) => {
      if (!prevPlayersRef.current.has(playerId)) {
        const playerInfo = playerInfoRef.current.get(playerId);
        if (playerInfo && prevPlayersRef.current.size > 0) {
          // Don't show notifications on initial load
          toast.success(`${playerInfo.username} joined the race!`, {
            description: 'A new racer has entered the competition',
          });
        }
      }
    });

    // Check for players who left
    prevPlayersRef.current.forEach((playerId) => {
      if (!currentPlayerIds.has(playerId)) {
        const playerInfo = playerInfoRef.current.get(playerId);
        if (playerInfo) {
          toast.info(`${playerInfo.username} left the race`, {
            description: 'A racer has left the competition',
          });
          // Optionally remove from cache after showing notification
          playerInfoRef.current.delete(playerId);
        } else {
          // Fallback if we don't have the player info
          toast.info(`A player left the race`);
        }
      }
    });

    prevPlayersRef.current = currentPlayerIds;
  }, [currentPlayers]);

  return (
    <div className='p-4 mt-5'>
      {isLoading && (
        <div className='flex flex-col items-center justify-center'>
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
              className='invert'
            />
          </motion.div>
          <p className={`text-center mt-2 text-white`}>Revving engine...</p>
        </div>
      )}
      {error && Number(status) === 500 && (
        <p className='text-center text-red-500'>
          Error: {error.message} with status {status}
        </p>
      )}
      <AlertDialog open={isDialogOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>
            <AlertDialogHeader>{dialogContent.title}</AlertDialogHeader>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {dialogContent.description}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <Link href={'/'}>
              <MarioButton>Home</MarioButton>
            </Link>
            <Link href={'/join'}>
              <MarioButton>Join a new race</MarioButton>
            </Link>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {playerReportedRaceEnded && (
        <div>
          <AlertDialog open={true}>
            <AlertDialogContent>
              <AlertDialogTitle>Waiting for more reports</AlertDialogTitle>
              <AlertDialogDescription>
                <div className='flex flex-col items-center justify-center pb-4'>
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
                </div>
                <p>
                  Waiting for {5 - (race?.raceEndedReports.length ?? 0)} more
                  people to report that the race has ended.
                </p>
              </AlertDialogDescription>
              <AlertDialogFooter>
                <p className='text-sm'>Made a mistake? Cancel your report</p>
                <form action={cancelRaceEndedAction}>
                  <input
                    type='hidden'
                    name='raceCode'
                    value={race?._id.toString()}
                  />
                  <MarioButton
                    loading={waitingForCancel}
                    onClick={() => {
                      setWaitingForCancel(true);
                      setTimeout(() => {
                        setWaitingForCancel(false);
                      }, 5000);
                    }}
                  >
                    Race hasn&apos;t ended
                  </MarioButton>
                </form>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {needToReportPlayerPositions && (
        <ReportPlayerPosition race={race}></ReportPlayerPosition>
      )}

      {waitingForMoreReports && (
        <div>
          <AlertDialog open={true}>
            <AlertDialogContent>
              <AlertDialogTitle>Waiting for more reports</AlertDialogTitle>
              <AlertDialogDescription>
                <div className='flex flex-col items-center justify-center pb-4'>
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
                </div>
                Waiting for {race.reportsNeeded.length} more people to report
                the position that players are in.
                <br></br> Waiting for up to{' '}
                {formatDuration(timeWaitingForAllReports)}.
              </AlertDialogDescription>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      <div className='grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 justify-items-center'>
        <AnimatePresence mode='popLayout'>
          {currentPlayers.map((p) => (
            <motion.div
              key={p.player._id.toString()}
              layout
              initial={{
                opacity: 0,
                scale: 0.8,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.8,
                y: -20,
              }}
              transition={{
                duration: 0.3,
                type: 'spring',
                stiffness: 200,
                damping: 20,
              }}
              className='flex w-full min-w-0 max-w-xs justify-center'
            >
              <UserBar user={p.player} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {race?.rankChange && <RankChangeDisplay race={race}></RankChangeDisplay>}

      {/* Show empty state if no players */}
      {!isLoading && !error && currentPlayers.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className='text-center text-gray-500 py-8'
        >
          No players in this race yet
        </motion.div>
      )}
    </div>
  );
}
