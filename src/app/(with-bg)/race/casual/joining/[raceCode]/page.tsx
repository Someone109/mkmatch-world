import { validObjectID } from '@/lib/MongoDB/MongoCollection';
import JoinCasualRace from './joinCasualRace';
import { getCasualRace } from '@/lib/redis/casualRace';
import { cookieUserID } from '@/lib/helper';
import { redirect } from 'next/navigation';

export default async function Page({
  params,
}: {
  params: Promise<{ raceCode: string }>;
}) {
  const { raceCode } = await params;

  const userID = await cookieUserID();
  validObjectID(raceCode);
  const race = await getCasualRace(raceCode);
  const userInRace = race.players.some(
    (p) => p.player._id.toString() === userID
  );
  if (userInRace) redirect(`/race/casual/${race._id.toString()}`);
  const userJoiningRace = race.joiningPlayers.some(
    (p) => p.playerID === userID
  );
  if (!userJoiningRace) {
    throw Error("You aren't part of this race and can't join it!");
  }

  return <JoinCasualRace race={race}></JoinCasualRace>;
}
