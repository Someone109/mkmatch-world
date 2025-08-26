'use client';
import { UserBar } from '@/components/ui/userBar';
import { CasualRaceSchema } from '@/lib/redis/casualRace';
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
import { formatDuration } from '@/lib/clientHelpers';
import { DialogFooter } from '@/components/ui/dialog';
import { reportPlayerNum } from './actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useCookiesNext } from 'cookies-next';
import MarioButton from '@/components/ui/marioButton';
import { AlertDialogTitle } from '@radix-ui/react-alert-dialog';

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
  race: CasualRaceSchema | null;
  error: Error | null;
  status: string | null;
  isLoading: boolean;
}) {
  //set for all previous players
  const prevPlayersRef = useRef<Set<string>>(new Set());
  // Store player info by ID for notifications
  const playerInfoRef = useRef<Map<string, UserInfo>>(new Map());

  const [timeToCompleteForm, setTimeToCompleteForm] = useState<number>(-1);

  const [lastReportTime, setLastReportTime] = useState<number>(0);
  const [isOnCooldown, setIsOnCooldown] = useState<boolean>(false);

  const currentPlayers = useMemo(() => race?.players || [], [race?.players]);

  const cookies = useCookiesNext();

  useEffect(() => {
    const userID = cookies.getCookie('localUserID');
    const reportFound = race?.neededReports.find((p) => p.playerID === userID);

    if (!reportFound) {
      setTimeToCompleteForm(-1);
      return;
    }

    // Check if user is on cooldown
    const now = Date.now();
    if (lastReportTime > 0 && now - lastReportTime < 10000) {
      setTimeToCompleteForm(-1);
      setIsOnCooldown(true);

      // Set a timeout to clear cooldown after remaining time
      const remainingCooldown = 10000 - (now - lastReportTime);
      const cooldownTimeout = setTimeout(() => {
        setIsOnCooldown(false);
      }, remainingCooldown);

      return () => clearTimeout(cooldownTimeout);
    }

    setIsOnCooldown(false);
    const deadline = new Date(reportFound.timestamp).getTime() + 2 * 60 * 1000;

    const updateCountdown = () => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((deadline - now) / 1000));
      setTimeToCompleteForm(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [race, cookies, lastReportTime]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogContent, setDialogContent] = useState({
    title: '',
    description: '',
  });

  useEffect(() => {
    if (error && Number(status) === 403) {
      setIsDialogOpen(true);
      setDialogContent({
        title: 'Timed out!',
        description:
          'Your device was disconnected from the server for more 30 seconds, and was automatically removed from the race! You can choose to join a new race, or go home.',
      });
    }
    if (timeToCompleteForm === 0) {
      setIsDialogOpen(true);
      setDialogContent({
        title: 'You ran out of time!',
        description:
          "You didn't respond to the form within 5 mins, so you've been removed from the race!",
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
  }, [error, race?.status, status, timeToCompleteForm]);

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
          // remove from cache after showing notification
          playerInfoRef.current.delete(playerId);
        } else {
          // Fallback if we don't have the player info
          toast.info(`A player left the race`);
        }
      }
    });

    prevPlayersRef.current = currentPlayerIds;
  }, [currentPlayers]);

  const handleReportSubmit = (formData: FormData) => {
    // Record the current time
    setLastReportTime(Date.now());
    setTimeToCompleteForm(-1);
    return reportPlayerNum(formData);
  };

  const maxPlayers = race?.maxRacePlayers;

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

      <AlertDialog open={timeToCompleteForm > 0 && !isOnCooldown}>
        <AlertDialogContent enableTilt={false}>
          <AlertDialogTitle>
            <AlertDialogHeader>
              How many players are in the race?
            </AlertDialogHeader>
          </AlertDialogTitle>
          <AlertDialogDescription>
            Player reports are the only way we can keep the number of people in
            a lobby accurate. Thank you for completing this form! You have{' '}
            {formatDuration(timeToCompleteForm)} to complete the form.
          </AlertDialogDescription>
          <form action={handleReportSubmit}>
            <input type='hidden' name='raceCode' value={race?._id.toString()} />
            <div className='space-y-2'>
              <Label htmlFor='playerCount'>Number of Players</Label>
              <Input
                type='number'
                name='playerCount'
                id='playerCount'
                min={1}
                max={maxPlayers}
                required
                placeholder={`1-${maxPlayers}`}
                className='w-full'
              />
            </div>
            <DialogFooter className='gap-2 mt-4'>
              <MarioButton
                type='submit'
                onClick={() => setTimeToCompleteForm(-1)}
              >
                Confirm
              </MarioButton>
            </DialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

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
