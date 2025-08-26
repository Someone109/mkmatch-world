import { createSSEStream } from '@/lib/helper';
import { updatePlayerCheckIn } from '@/lib/redis/rankedRace';
import { cookieUserID } from '@/lib/helper';
import type { NextRequest } from 'next/server';
import { getRankedRace } from '@/lib/redis/rankedRace';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ raceCode: string }> }
) {
  const { raceCode } = await params;

  const { stream, cleanup } = createSSEStream({
    intervalMS: 5000,
    onTick: async () => {
      const userID = await cookieUserID();
      const race = await getRankedRace(raceCode);
      const foundPlayer = race.players.find(
        (p) => p.player._id.toString() === userID
      );
      if (!foundPlayer) {
        throw new Error("You're not in this race.");
      }

      foundPlayer.checkIn = new Date();
      await updatePlayerCheckIn(raceCode, userID);
      return { rankedRace: race };
    },
    onError: (e) => {
      if (e instanceof Error && e.message.includes('not in this race')) {
        return { status: 403, error: e.message };
      }
      return {
        status: 500,
        error: e instanceof Error ? e.message : 'Unknown Error',
      };
    },
    onAbort: () => {},
  });

  req.signal?.addEventListener('abort', cleanup);

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
