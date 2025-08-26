'use client';
/* eslint-disable @next/next/no-img-element */

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { handleFormSubmission } from './actions';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Loader2Icon } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';

const isValidFile = (file: unknown) =>
  typeof File !== 'undefined' &&
  file instanceof File &&
  ['image/jpeg', 'image/png'].includes(file.type);

const FormSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9]+$/, {
      message: 'Username must be alphanumeric with no spaces',
    }),
  name: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9 ]+$/, {
      message: 'Name must be alphanumeric',
    }),
  profilePic: z.union([
    z
      .any()
      .refine(isValidFile, { message: 'Must be JPEG or PNG' })
      .refine((f) => f.size <= 5 * 1024 * 1024, {
        message: 'Max file size is 5MB',
      }),
    z.string().url(),
    z.string().base64(),
  ]),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

type EditProfileFormProps = {
  user: {
    name: string;
    username: string;
    pfpUrl: string;
  };
};

const defaultPFPURL = `${window.location.origin}/uploads/default.jpg`;

export function EditProfileForm({ user }: EditProfileFormProps) {
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      username: user.username,
      name: user.name,
      profilePic: user.pfpUrl,
    },
  });

  const [previewUrl, setPreviewUrl] = useState(user.pfpUrl);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSubmitDisabled, setButtonDisable] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const [pfpResetDisabled, setPfpResetDisabled] = useState(
    user.pfpUrl === defaultPFPURL
  );

  function handlePFPReset() {
    setPreviewUrl(defaultPFPURL);
    setFileName(null);
    setPfpResetDisabled(true);
  }

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    const formData = new FormData();
    formData.append('username', data.username);
    formData.append('name', data.name);
    if (pfpResetDisabled) {
      formData.append('profilePic', defaultPFPURL);
    } else {
      formData.append(
        'profilePic',
        data.profilePic instanceof File ? data.profilePic : data.profilePic
      );
    }
    formData.append('cfTurnstileResponse', data.cfTurnstileResponse);
    setButtonDisable(true);
    try {
      await handleFormSubmission(formData);
      toast.success('Profile updated!');
      window.location.reload();
    } catch (error) {
      setButtonDisable(false);
      if (error instanceof Error) {
        toast.error(`Error: ${error.message}`);
      } else toast.error('Something went wrong.');
    }
  };

  return (
    <div className='flex items-center justify-center px-4'>
      <div className=' p-6 rounded-lg max-w-md w-full space-y-6'>
        <h1 className='text-2xl font-semibold text-center text-gray-800'>
          Edit Your Profile
        </h1>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            {/* Name */}
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Username */}
            <FormField
              control={form.control}
              name='username'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Profile Pic */}
            <FormField
              control={form.control}
              name='profilePic'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Profile Picture</FormLabel>
                  <FormControl>
                    <div className='flex items-center gap-4'>
                      <label
                        htmlFor='upload'
                        className='px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md cursor-pointer transition flex items-center gap-2'
                      >
                        <Image
                          src='/icons/upload-svgrepo-com.svg'
                          width={15}
                          height={15}
                          alt='Upload'
                        />
                        Upload
                      </label>

                      <input
                        id='upload'
                        type='file'
                        accept='image/png,image/jpeg'
                        className='hidden'
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          field.onChange(file);
                          setPreviewUrl(URL.createObjectURL(file));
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
                        <div className='invert'>
                          <Image
                            src='/icons/reset-svgrepo-com.svg'
                            width={15}
                            height={15}
                            alt='Reset Profile'
                          ></Image>
                        </div>
                        Reset to Default
                      </Button>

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
                        alt='Preview'
                        className='rounded-full w-24 h-24 object-cover'
                      />
                    </div>
                  )}

                  <FormMessage />
                </FormItem>
              )}
            />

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
                'w-full py-2 px-4 rounded-md font-semibold transition flex items-center justify-center gap-2',
                isSubmitDisabled
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              )}
            >
              {isSubmitDisabled && <Loader2Icon className='animate-spin' />}
              {isSubmitDisabled ? 'Saving Changes' : 'Save Changes'}
              <div className='invert'>
                <Image
                  src='/icons/edit-profile-svgrepo-com.svg'
                  width={15}
                  height={15}
                  alt='Reset Profile'
                ></Image>
              </div>
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
