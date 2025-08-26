import { getAuthUser } from '@/lib/helper';
import JoinCasualForm from './form';

export default async function joinCasual() {
  const user = await getAuthUser();

  

  return <JoinCasualForm user={user}></JoinCasualForm>;
}
