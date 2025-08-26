import { handleOnboarding } from '@/lib/helper';
import { CreateNewRace } from './newRaceForm';

export default async function Page() {
  handleOnboarding();

  return <CreateNewRace></CreateNewRace>;
}
