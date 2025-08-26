'use client';
import { useEffect, useRef, useState } from 'react';
import { CasualRaceSchema } from '@/lib/redis/casualRace';
import superjson from 'superjson';

type jsonType = {
  casualRace: CasualRaceSchema;
  error: string;
  status: string;
};

export function useRaceHeartbeat(raceCode: string) {
  const [race, setRace] = useState<CasualRaceSchema | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const apiEndpoint = `/api/race/casual/${raceCode}/heartbeat`;

  useEffect(() => {
    const es = new EventSource(apiEndpoint);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data: jsonType = superjson.parse(event.data);

        if (data.casualRace) {
          setRace(data.casualRace);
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
