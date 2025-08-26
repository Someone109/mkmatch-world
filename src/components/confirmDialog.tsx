import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import MarioButton from './ui/marioButton';
import { useState } from 'react';
import { toast } from 'sonner';

export function ConfirmDialog({
  trigger,
  title,
  description,
  raceCode,
  formAction,
  instantClose = false,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  raceCode: string;
  formAction: (formData: FormData) => Promise<void>;
  instantClose?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    try {
      await formAction(formData);
      if (instantClose) {
        setOpen(false);
      }
    } catch (e) {
      setLoading(false);
      if (e instanceof Error) {
        toast.error(`Error: ${e.message}`);
      } else {
        toast.error('An unexpected error has occurred. Please try again.');
      }
    } finally {
      if (!instantClose) {
        setTimeout(() => {
          setLoading(false);
        }, 5000);
      } else {
        setOpen(false);
        setLoading(false);
        toast.success('Successfully submitted that the race has ended!');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild onClick={() => setOpen(true)}>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            await handleSubmit(formData);
          }}
          className='mt-2'
        >
          <input type='hidden' name='raceCode' value={raceCode} />
          <DialogFooter className='gap-2'>
            <MarioButton className='mx-3' type='submit' loading={loading}>
              Confirm
            </MarioButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
