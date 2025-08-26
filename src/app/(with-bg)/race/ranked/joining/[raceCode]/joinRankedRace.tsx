'use client';

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useFormStatus } from 'react-dom';
import {
  confirmJoinedRace,
  reportIncorrectSettings,
  reportCodeInvalid,
} from './actions';
import MarioButton from '@/components/ui/marioButton';
import { insertDashInMiddle } from '@/lib/clientHelpers';
import { RankedRaceSchema } from '@/lib/redis/rankedRace';
export default function JoinRankedRace(props: { race: RankedRaceSchema }) {
  const race = props.race;
  const raceCode = race.raceCode;

  return (
    <div className='flex items-center justify-center w-full'>
      <div
        className='mt-10 rounded-[60px] bg-white/20
           p-5 justify-center'
      >
        <div className='mx-auto space-y-6 p-6 shadow-sm rounded-[48px] border-[5px] border-black'>
          <div className='mx-auto mt-10 space-y-6'>
            <h1 className='text-2xl font-bold text-center'>
              Race Code: {insertDashInMiddle(raceCode)}
            </h1>
            <p className='text-center'>Join the lobby with the code above! </p>

            <form action={confirmJoinedRace} className='w-full'>
              <input
                type='hidden'
                name='raceCode'
                value={race._id.toString()}
              />
              <SubmitButton
                className='from-green-400 to-green-600 hover:from-green-500 hover:to-green-700'
                label='Joined Race'
              />
            </form>

            <Dialog>
              <DialogTrigger asChild>
                <MarioButton className='from-yellow-400 to-yellow-600 hover:from-yellow-500 hover:to-yellow-700'>
                  Report Incorrect Settings
                </MarioButton>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Report Incorrect Settings</DialogTitle>
                </DialogHeader>
                <p className='mt-2'>
                  Are you sure you want to report incorrect race settings?{' '}
                  <br /> You will be redirected to join a new lobby
                </p>
                <form action={reportIncorrectSettings}>
                  <input
                    type='hidden'
                    name='raceCode'
                    value={race._id.toString()}
                  />
                  <DialogFooter className='mt-4'>
                    <SubmitButton label='Yes, Report' />
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <MarioButton>Code Doesn&apos;t Work</MarioButton>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Code Not Working</DialogTitle>
                </DialogHeader>
                <p className='mt-2'>
                  Confirm that the race code is not working? <br /> You will be
                  redirected to join a new lobby
                </p>
                <form action={reportCodeInvalid}>
                  <input
                    type='hidden'
                    name='raceCode'
                    value={race._id.toString()}
                  />
                  <DialogFooter className='mt-4'>
                    <SubmitButton label='Yes, Submit Issue' />
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </div>
  );
}

function SubmitButton({
  label,
  className,
}: {
  label: string;
  variant?: 'default' | 'destructive';
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <MarioButton type='submit' loading={pending} className={className}>
      {label}
    </MarioButton>
  );
}
