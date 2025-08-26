import FrostedGlassCard from '@/components/ui/frostedGlassCard';
import MarioButton from '@/components/ui/marioButton';
import Image from 'next/image';
import Link from 'next/link';

export default async function JoinGamePage() {
  return (
    <FrostedGlassCard className='pt-10'>
      <h1>
        What type of game <br></br>would you like to join?
      </h1>
      <div className='flex flex-col space-y-4'>
        <Link href='/join/casual'>
          <MarioButton className='hover:from-blue-600 hover:to-blue-700 from-blue-500 to-blue-600'>
            Casual
            <Image
              src='/icons/beach-chair-summer-svgrepo-com.svg'
              width={30}
              height={30}
              alt='Casual Icon'
              className='filter invert'
            ></Image>
          </MarioButton>
        </Link>
        <Link href='/join/ranked'>
          <MarioButton className='hover:from-blue-600 hover:to-blue-700 from-blue-500 to-blue-600'>
            Ranked
            <Image
              src='/icons/sword-svgrepo-com.svg'
              width={25}
              height={25}
              alt='Casual Icon'
              className='filter invert'
            ></Image>
          </MarioButton>
        </Link>
      </div>
    </FrostedGlassCard>
  );
}
