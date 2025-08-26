'use client';
import { useEffect, useRef, useState } from 'react';
import superjson from 'superjson';
import { RankedRaceSchema } from '@/lib/redis/rankedRace';

type jsonType = {
  rankedRace: RankedRaceSchema;
  error: string;
  status: string;
};

export function useRaceHeartbeat(raceCode: string) {
  const [race, setRace] = useState<RankedRaceSchema | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const apiEndpoint = `/api/race/ranked/${raceCode}/heartbeat`;

  useEffect(() => {
    const es = new EventSource(apiEndpoint);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data: jsonType = superjson.parse(event.data);

        if (data.rankedRace) {
          setRace(data.rankedRace);
        } else if (data.error) {
          setStatus(data.status ?? null);
          setError(new Error(data.error));
          es.close();
        }
      } catch {
        setError(new Error('Unexpected data from server'));
      }
    };

    es.onerror = () => {
      setError(new Error('Event stream error'));
      es.close();
    };

    return () => es.close();
  }, [apiEndpoint, raceCode]);

  return {
    race,
    status,
    error,
    isLoading: !error && !race,
  };
}
