import RaceClientWrapper from './raceClientWrapper';

export default async function Page({
  params,
}: {
  params: Promise<{ raceCode: string }>;
}) {
  const { raceCode } = await params;
  return <RaceClientWrapper raceCode={raceCode} />;
}
