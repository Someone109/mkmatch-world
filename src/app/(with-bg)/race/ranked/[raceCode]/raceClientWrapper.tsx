'use client';

import RaceHeader from './RaceHeader';
import RaceUserSection from './RaceUserSection';
import { useRaceHeartbeat } from './useRaceHeartbeat';

export default function RaceClientWrapper({ raceCode }: { raceCode: string }) {
  const { race, status, error, isLoading } = useRaceHeartbeat(raceCode);

  return (
    <div>
      <RaceHeader
        race={race}
        raceCode={raceCode}
        status={status}
        error={error}
        isLoading={isLoading}
      />
      <RaceUserSection
        race={race}
        status={status}
        error={error}
        isLoading={isLoading}
      />
    </div>
  );
}
