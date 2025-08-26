'use client';

/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { handleFormSubmission } from './actions';
import { Tabs } from '@radix-ui/react-tabs';
import { TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Loader2Icon } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import FrostedGlassCard from '@/components/ui/frostedGlassCard';

const isValidFile = (file: unknown) =>
  typeof File !== 'undefined' &&
  file instanceof File &&
  ['image/jpeg', 'image/png'].includes(file.type);

const FormSchema = z.object({
  username: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(20, { message: 'Username must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Username must be alphanumeric with no spaces',
    }),
  name: z
    .string()
    .min(3, { message: 'Name must be at least 3 characters' })
    .max(20, { message: 'Name must be at most 20 characters' })
    .regex(/^[a-zA-Z0-9 ]+$/, {
      message: 'Name must be alphanumeric',
    }),
  profilePic: z.union([
    //check if valid file
    z
      .any()
      .refine(isValidFile, {
        message: 'Invalid File type. Must be JPEG or PNG',
      })
      .refine((file) => file.size <= 5 * 1024 * 1024, {
        message: 'File size must be less than 5MB',
      }),
    //check if valid image URL
    z.string().url('Must be a Valid URL!'),
    z.string().base64(),
  ]),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

const defaultPFPURL = `${process.env.NEXT_PUBLIC_BASE_URL}/uploads/default.jpg`;

type InputFormProps = {
  defaultName?: string | null;
  defaultUserName?: string | null;
  defaultPFP?: string | null;
};

export function InputForm({
  defaultName,
  defaultUserName,
  defaultPFP,
}: InputFormProps) {
  'use client';

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      username: defaultUserName || '',
      name: defaultName || '',
      profilePic: defaultPFP || defaultPFPURL,
    },
  });

  const searchParams = useSearchParams();

  const [turnstileToken, setTurnstileToken] = useState('');

  const [previewUrl, setPreviewUrl] = useState<string | null>(
    defaultPFP || defaultPFPURL
  );

  const [pfpResetDisabled, setPfpResetDisabled] = useState(defaultPFP === null);

  function handlePFPReset() {
    setPreviewUrl(defaultPFPURL);
    setFileName(null);
    setPfpResetDisabled(true);
  }


  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    const formData = new FormData();
    formData.append('username', data.username);
    formData.append('name', data.name);
    const callbackURL = searchParams.get('callbackUrl');
    if (callbackURL) formData.append('callbackURL', callbackURL);
    if (data.profilePic instanceof File) {
      formData.append('profilePic', data.profilePic);
    } else {
      if (pfpResetDisabled) {
        formData.append('profilePic', defaultPFPURL);
      } else {
        formData.append('profilePic', data.profilePic);
      } // string case
    }

    formData.append('cfTurnstileResponse', data.cfTurnstileResponse);

    setButtonDisable(true);

    try {
      await handleFormSubmission(formData); // server action
      toast.success('Profile Created!');
    } catch (err) {
      setButtonDisable(false);
      if (err instanceof Error) {
        toast.error(`Error: ${err.message}`);
      } else {
        toast.error('An unknown error occurred.');
      }
    }
  }

  const [isSubmitDisabled, setButtonDisable] = useState(true);
  const [fileName, setFileName] = useState<string | null>(null);

  const message =
    defaultName || defaultUserName || defaultPFP
      ? 'Data was automatically imported from your login provider'
      : '';

  return (
    <FrostedGlassCard className='pt-10'>
      <h1 className='text-2xl font-bold text-gray-800 text-center pb-2'>
        Just a few questions before we start!
      </h1>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
          {message && <p className='text-sm text-gray-600'>{message}</p>}

          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder='Enter your name' {...field} />
                </FormControl>
                <FormMessage />
                <FormDescription>
                  Enter the name you want other people to know you by
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='username'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username</FormLabel>
                <FormControl>
                  <Input placeholder='Enter your username' {...field} />
                </FormControl>
                <FormMessage />
                <FormDescription>
                  Enter your Mario Kart Username
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='profilePic'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Profile Picture</FormLabel>
                <FormControl>
                  <div className='flex items-center gap-4'>
                    {/* Upload Button */}
                    <label
                      htmlFor='profilePic'
                      className='flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md cursor-pointer transition'
                    >
                      <Image
                        src='/icons/upload-svgrepo-com.svg'
                        alt='Upload Icon'
                        height={15}
                        width={15}
                      ></Image>
                      Upload
                    </label>

                    {/* Hidden Input */}
                    <input
                      id='profilePic'
                      type='file'
                      accept='image/png,image/jpeg'
                      className='hidden'
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        field.onChange(file);
                        const url = URL.createObjectURL(file);
                        setPreviewUrl(url);
                        setFileName(file.name);
                        setPfpResetDisabled(false);
                      }}
                    />

                    <Button
                      type='button'
                      onClick={handlePFPReset}
                      disabled={pfpResetDisabled}
                      className={cn(
                        'px-3 py-1.5 text-sm font-medium rounded-md transition',
                        pfpResetDisabled
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-red-500 hover:bg-red-600 text-white'
                      )}
                    >
                      <Image
                        src='/icons/reset-svgrepo-com.svg'
                        alt='Reset Profile'
                        width={15}
                        height={15}
                        className='invert'
                      ></Image>
                      Reset to Default
                    </Button>

                    {/* File Name */}
                    {fileName && (
                      <p className='text-sm text-gray-700 truncate flex-1 min-w-0 max-w-[150px]'>
                        {fileName}
                      </p>
                    )}
                  </div>
                </FormControl>

                {previewUrl && (
                  <div className='mt-4 flex justify-center'>
                    <img
                      src={previewUrl}
                      alt='Profile preview'
                      className='w-24 h-24 rounded-full object-cover'
                    />
                  </div>
                )}

                <FormMessage />
              </FormItem>
            )}
          />

          <p className='text-gray-700'>Are you over 13?</p>
          <Tabs
            defaultValue='no'
            className='w-[400px]'
            //toggle submit on/off when age toggle is changed
            onValueChange={() => setButtonDisable(!isSubmitDisabled)}
          >
            <TabsList>
              <TabsTrigger value='yes'>Yes</TabsTrigger>
              <TabsTrigger value='no'>No</TabsTrigger>
            </TabsList>
            <TabsContent value='yes'></TabsContent>
            <TabsContent value='no' className='pt-3 text-red-400 text-sm'>
              Due to COPPA legislation we can&#39;t create an account for those
              under 13.
            </TabsContent>
          </Tabs>

          <div>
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

          <Button
            type='submit'
            disabled={isSubmitDisabled}
            className={cn(
              'w-full py-2 px-4 font-semibold rounded-md transition duration-200 flex items-center justify-center gap-2',
              isSubmitDisabled
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            )}
          >
            {form.formState.isSubmitting && (
              <Loader2Icon className='animate-spin' />
            )}
            {form.formState.isSubmitting
              ? 'Creating Account'
              : 'Create Account'}
            <Image
              src='/icons/user-plus-alt-1-svgrepo-com.svg'
              alt='Create User'
              width={15}
              height={15}
            ></Image>
          </Button>
        </form>
      </Form>
    </FrostedGlassCard>
  );
}
