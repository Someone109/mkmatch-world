'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Turnstile } from '@marsidev/react-turnstile';

import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { joinCasualAction } from './actions';
import { UserProfile } from '@/lib/MongoDB/userDb';
import { toast } from 'sonner';
import { useGetCookie } from 'cookies-next';
import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MarioButton from '@/components/ui/marioButton';

const joinCasualSchema = z.object({
  name: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(20, { message: 'Username must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Username must be alphanumeric with no spaces',
    }),
  updateProfile: z.boolean().optional(),
  playerCount: z.enum(['12', '24']),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

type JoinCasualFormValues = z.infer<typeof joinCasualSchema>;

export default function JoinCasualForm({ user }: { user?: UserProfile }) {
  const getCookie = useGetCookie();
  const [defaultUsername, setDefaultUsername] = useState('Anonymous');
  const [turnstileToken, setTurnstileToken] = useState('');

  const form = useForm<JoinCasualFormValues>({
    resolver: zodResolver(joinCasualSchema),
    defaultValues: {
      name: user?.username ?? defaultUsername,
      updateProfile: true,
      playerCount: '24',
    },
  });

  useEffect(() => {
    const usernameCookie = getCookie('username');
    const rawPlayerNumCookie = getCookie('playerNum');
    const playerNumCookie = rawPlayerNumCookie === '24' ? '24' : '12';
    if (usernameCookie) {
      const name = user?.username ?? usernameCookie;
      setDefaultUsername(name);
      form.reset({
        name,
        updateProfile: true,
        playerCount: playerNumCookie,
      });
    }
  }, [form, getCookie, user?.username]);

  const onSubmit = async (values: JoinCasualFormValues) => {
    try {
      if (!user) {
        values.updateProfile = false;
      }
      await joinCasualAction(values);
    } catch (err) {
      if (err instanceof Error) {
        if (err.message === 'NEXT_REDIRECT') {
          toast.success('Redirecting!');
        } else {
          toast.error(`Error: ${err.message}`);
        }
      } else {
        toast.error('An unknown error occurred.');
      }
    }
  };

  return (
    <div className='flex items-center justify-center w-min-[500]'>
      <div
        className='mt-10 rounded-[60px] bg-gradient-to-br bg-white/40
           flex p-5'
      >
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className='max-w-md mx-auto space-y-6 p-6 shadow-sm rounded-[48px] border-[5px] border-black min-w-90'
          >
            <div className='space-y-2'>
              <Label htmlFor='name'>Mario Kart User Name:</Label>
              <Input
                type='text'
                id='name'
                placeholder='Enter Username'
                {...form.register('name')}
              />

              <Controller
                control={form.control}
                name='playerCount'
                render={({ field }) => (
                  <div className='space-y-2'>
                    <Label>How many players?</Label>
                    <Tabs
                      value={field.value}
                      onValueChange={(val) => field.onChange(val)}
                      className='w-full'
                    >
                      <TabsList className='grid grid-cols-2 gap-2'>
                        <TabsTrigger value='12'>12 Players</TabsTrigger>
                        <TabsTrigger value='24'>24 Players</TabsTrigger>
                      </TabsList>
                    </Tabs>
                    {form.formState.errors.playerCount && (
                      <p className='text-red-500 text-sm'>
                        {form.formState.errors.playerCount.message}
                      </p>
                    )}
                  </div>
                )}
              />

              {form.formState.errors.name && (
                <p className='text-red-500 text-sm'>
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            {user && (
              <div className='flex items-center space-x-2'>
                <Controller
                  control={form.control}
                  name='updateProfile'
                  render={({ field }) => (
                    <Checkbox
                      id='updateProfile'
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className='data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600'
                    />
                  )}
                />
                <Label htmlFor='updateProfile'>Update Profile</Label>
              </div>
            )}

            <Turnstile
              siteKey={
                process.env.NEXT_PUBLIC_TURNSTILE_KEY ??
                'Unable to find Turnstile Site Key in env'
              }
              onSuccess={(token) => {
                setTurnstileToken(token);
                form.setValue('cfTurnstileResponse', token);
              }}
              options={{ theme: 'light' }}
            />

            <div>
              {form.formState.errors.cfTurnstileResponse && (
                <p className='text-red-500 text-sm'>
                  {form.formState.errors.cfTurnstileResponse.message}
                </p>
              )}
            </div>

            <input
              type='hidden'
              {...form.register('cfTurnstileResponse')}
              value={turnstileToken}
            />

            <MarioButton
              type='submit'
              loading={form.formState.isSubmitting}
              imageSrc='/icons/paper-airplane-svgrepo-com.svg'
            >
              Submit
            </MarioButton>
          </form>
        </Form>
      </div>
    </div>
  );
}
