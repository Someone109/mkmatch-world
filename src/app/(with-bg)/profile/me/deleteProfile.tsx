import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
} from '@/components/ui/dialog';
import { handleUserDelete } from './actions';
import Image from 'next/image';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { DialogTitle } from '@radix-ui/react-dialog';

export function DeleteProfile() {
  return (
    <div className='mt-4'>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant='outline'>
            <div className='invert'>
              <Image
                src='/icons/trash-blank-svgrepo-com.svg'
                className='w-4 h-4'
                alt='Upload'
                width={15}
                height={15}
              />
            </div>
            Delete Profile
          </Button>
        </DialogTrigger>
        <DialogContent
          className='max-w-sm p-4 shadow-md text-center space-y-4'
          enableTilt={false}
        >
          <VisuallyHidden>
            <DialogTitle>Delete Profile</DialogTitle>
          </VisuallyHidden>
          <DialogHeader>
            <h3 className='text-lg font-semibold'>Are you sure?</h3>
            <p className='text-sm text-gray-500'>
              This action cannot be undone. Your profile will be permanently
              deleted.
            </p>
          </DialogHeader>
          <form action={handleUserDelete}>
            <Button type='submit' variant='destructive' className='w-full'>
              Yes, delete my profile
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
