import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import JoinRankedRace from './joinRankedRace';
import { cookieUserID } from '@/lib/helper';
import { redirect } from 'next/navigation';
import { getRankedRace } from '@/lib/redis/rankedRace';

export default async function Page({
  params,
}: {
  params: Promise<{ raceCode: string }>;
}) {
  const { raceCode } = await params;

  const userID = await cookieUserID();
  validObjectID(raceCode);
  const race = await getRankedRace(raceCode);
  const userInRace = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (userInRace) redirect(`/race/ranked/${race._id.toString()}`);
  const userJoiningRace = race.joiningPlayers.some(
    (p) => p.playerID === userID
  );
  if (!userJoiningRace) {
    throw Error("You aren't part of this race and can't join it!");
  }

  return <JoinRankedRace race={race}></JoinRankedRace>;
}
