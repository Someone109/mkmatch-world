'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { handleRaceCodeSubmit } from './actions';
import MarioButton from '@/components/ui/marioButton';
import { useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';

const FormSchema = z.object({
  raceCode: z
    .string()
    .min(6, {
      message: 'Your lobby code must be 6 characters.',
    })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Lobby code must be alphanumeric.',
    }),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

export function CreateNewRace() {
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      raceCode: '',
    },
  });

  const [isLoading, setLoading] = useState(false);

  function onSubmit(data: z.infer<typeof FormSchema>) {
    try {
      setLoading(true);
      handleRaceCodeSubmit(data.raceCode, data.cfTurnstileResponse);
    } catch (err) {
      if (err instanceof Error) {
        toast.error(`Error: ${err.message}`);
      } else {
        toast.error('An unknown error occurred.');
      }
      setLoading(false);
    }

    return true;
  }


  return (
    <div className='flex items-center justify-center pt-10'>
      <div className='w-fit mx-4 max-w-2xl rounded-[60px] bg-white/20 backdrop-blur-lg p-5 shadow-xl flex flex-col items-center'>
        <div className='flex items-center justify-center '>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className='w-full text-center max-w-md mx-auto space-y-6 p-6 shadow-sm rounded-[48px] border-[5px] border-black'
            >
              <FormField
                control={form.control}
                name='raceCode'
                render={({ field }) => (
                  <FormItem className='flex flex-col items-center space-y-2'>
                    <FormLabel className='text-lg font-bold'>
                      Create a New Lobby
                    </FormLabel>
                    <FormControl>
                      <InputOTP
                        maxLength={6}
                        {...field}
                        type='text'
                        inputMode='text'
                      >
                        <InputOTPGroup>
                          <InputOTPSlot index={0} className='border-black' />
                          <InputOTPSlot index={1} className='border-black' />
                          <InputOTPSlot index={2} className='border-black' />
                        </InputOTPGroup>
                        <InputOTPSeparator></InputOTPSeparator>
                        <InputOTPGroup>
                          <InputOTPSlot index={3} className='border-black' />
                          <InputOTPSlot index={4} className='border-black' />
                          <InputOTPSlot index={5} className='border-black' />
                        </InputOTPGroup>
                      </InputOTP>
                    </FormControl>
                    <FormDescription className='text-sm text-black text-center'>
                      There wasn&apos;t an available lobby, so you&apos;ll need
                      to create your own!
                      <br />
                      Please create a lobby that is: 150cc, no intermissions,
                      and normal bots, then enter the code above
                    </FormDescription>
                    <FormMessage />

                    <Turnstile
                      siteKey={
                        process.env.NEXT_PUBLIC_TURNSTILE_KEY ??
                        'Unable to find Turnstile Site Key in env'
                      }
                      onSuccess={(token) => {
                        form.setValue('cfTurnstileResponse', token);
                      }}
                      options={{ theme: 'light' }}
                    />
                  </FormItem>
                )}
              />

              <MarioButton
                type='submit'
                loading={isLoading}
                imageSrc='/icons/paper-airplane-svgrepo-com.svg'
              >
                Submit
              </MarioButton>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
