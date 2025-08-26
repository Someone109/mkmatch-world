import { RankedRaceSchema } from '@/lib/redis/rankedRace';
import { useCookiesNext } from 'cookies-next';
import { useState, useEffect } from 'react';
import { ReportElement } from './ReportElement';
import MarioButton from '@/components/ui/marioButton';
import { reportPlayerPositionAction } from './actions';
import { Dialog, DialogTitle, DialogContent } from '@/components/ui/dialog';
import { formatDuration } from '@/lib/clientHelpers';

export function ReportPlayerPosition({
  race,
}: {
  race: RankedRaceSchema | null;
}) {
  const cookies = useCookiesNext();
  const localUserID = cookies.getCookie('localUserID');
  const [isLoading, setIsLoading] = useState(false);

  const playersToReport = race?.reportsNeeded.find(
    (r) => r.playerID === localUserID
  );

  const [timeToReport, setTimeToReport] = useState(() => {
    return (
      (new Date().getTime() -
        (race?.raceEndedTime?.getTime() ?? new Date().getTime())) /
      1000
    );
  });

  useEffect(() => {
    const raceEndedTime =
      race?.raceEndedTime?.getTime() ?? new Date().getTime();
    const interval = setInterval(() => {
      setTimeToReport((new Date().getTime() - raceEndedTime) / 1000);
    }, 1000);
    return () => clearInterval(interval);
  }, [race?.raceEndedTime]);

  return (
    <div>
      <Dialog open={!!playersToReport}>
        <DialogTitle>Report Player Position</DialogTitle>
        <DialogContent enableTilt={false}>
          <form action={reportPlayerPositionAction}>
            <input type='hidden' name='raceCode' value={race?._id.toString()} />
            {playersToReport?.reportPlayerIDs.map((p) => {
              return (
                <ReportElement
                  race={race}
                  playerToReport={p}
                  key={`${p}report`}
                ></ReportElement>
              );
            })}
            <p className='text-sm text-muted-foreground'>
              You have {formatDuration(timeToReport)} left to submit a report.
            </p>
            <MarioButton
              type='submit'
              loading={isLoading}
              onClick={() => {
                setIsLoading(true);
                setTimeout(() => {
                  setIsLoading(false);
                }, 5000);
              }}
            >
              Confirm
            </MarioButton>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
