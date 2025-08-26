import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RankedRaceSchema } from '@/lib/redis/rankedRace';
import { useState } from 'react';

export function ReportElement({
  race,
  playerToReport,
}: {
  race: RankedRaceSchema | null;
  playerToReport: string;
}) {
  const foundPlayer = race?.players.find(
    (p) => p.player._id.toString() === playerToReport
  );

  const [playerDoesntExist, setPlayerDoesntExist] = useState(false);

  if (!foundPlayer) setPlayerDoesntExist(true);

  return (
    <div>
      {playerDoesntExist && (
        <input
          type='hidden'
          value='true'
          name={`${playerToReport}notInRace`}
        ></input>
      )}
      {!playerDoesntExist && (
        <div className='space-y-2'>
          <Avatar>
            <AvatarImage
              src={foundPlayer?.player.pfpUrl}
              alt={`${foundPlayer?.player.username}'s Icon`}
            />
            <AvatarFallback>
              {foundPlayer?.player.username.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <Label>What position is {foundPlayer?.player.username}?</Label>
          <Input
            type='number'
            name={`${playerToReport}position`}
            min={1}
            max={race?.playerNum}
            required
            placeholder={`1-${race?.playerNum ?? 24}`}
            className='w-full'
          />
          Is {foundPlayer?.player.username} not in the race?
          <Button variant={'link'}
            onClick={() => {
              setPlayerDoesntExist(true);
            }}
          >
            Click here!
          </Button>
        </div>
      )}
    </div>
  );
}
