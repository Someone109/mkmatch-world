import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EditProfileForm } from './editProfileForm';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
} from '@/components/ui/dialog';
import { UserProfile } from '@/lib/MongoDB/userDb';
import { DeleteProfile } from './deleteProfile';
import { DialogTitle } from '@radix-ui/react-dialog';
import { getRankString } from '@/lib/helper';
import Image from 'next/image';
import FrostedGlassCard from '@/components/ui/frostedGlassCard';

export default function ProfilePage({ user }: { user: UserProfile }) {
  const pfpUrl = user.pfpUrl;
  const name = user.name;
  const username = user.username;
  const rank = user.rank;
  const rankString = getRankString(rank);
  const rankImageURL = `/icons/ranks/${rankString}.png`;

  return (
    <FrostedGlassCard className='pt-10'>
      <Card className='w-full bg-transparent border-none shadow-none'>
        <CardHeader className='flex flex-col items-center space-y-2'>
          <Avatar className='w-20 h-20'>
            <AvatarImage src={pfpUrl} alt={name} />
            <AvatarFallback>{name?.charAt(0) ?? 'U'}</AvatarFallback>
          </Avatar>
          <CardTitle className='text-xl font-bold'>{name}</CardTitle>
          <CardDescription className='text-gray-500'>
            Mario Kart Username: {username}
          </CardDescription>
          <CardContent>
            <div className='flex items-center justify-center text-sm text-gray-600'>
              <span className='font-medium mr-1'>Rank:</span>
              <div className='relative w-6 h-6 mr-1'>
                <Image
                  src={rankImageURL}
                  alt={`Rank icon for ${rankString}`}
                  fill
                  className='object-contain rounded-sm'
                />
              </div>

              <span className='text-gray-700 font-semibold'>{rankString}</span>
              <span className='text-gray-500 pl-1'>({rank})</span>
            </div>
          </CardContent>
        </CardHeader>
        <CardContent className='pt-4'>
          <p className='text-sm text-gray-600'>Welcome to your profile page!</p>
          <div className='mt-4'>
            <Dialog>
              <DialogTitle className='sr-only'>Edit Profile</DialogTitle>
              <DialogTrigger asChild>
                <Button variant='outline'>
                  <Image
                    src='/icons/edit-profile-svgrepo-com.svg'
                    className='w-5 h-5 fill-black'
                    alt='Save'
                    width={15}
                    height={15}
                  ></Image>
                  Edit Profile
                </Button>
              </DialogTrigger>
              <DialogContent
                className='max-w-sm p-4 shadow-md'
                enableTilt={false}
              >
                <DialogHeader></DialogHeader>
                <EditProfileForm user={user} />
              </DialogContent>
            </Dialog>
          </div>
          <DeleteProfile></DeleteProfile>
        </CardContent>
      </Card>
    </FrostedGlassCard>
  );
}
