'use server';

import { auth, signOut } from '@/auth';
import {
  deleteUser,
  editUser,
  getUser,
  UserProfile,
} from '@/lib/MongoDB/userDb';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { z } from 'zod';
import { formatZodError, turnstileVerify } from '@/lib/helper';
import { fileTypeFromBuffer } from 'file-type';
import { redirect } from 'next/navigation';
import { getCacheKey, imageAndNameOk } from '@/lib/moderation';
import { redisClient } from '@/lib/redis/redisConnect';

export const isValidFile = async (file: unknown): Promise<boolean> => {
  if (typeof file === 'string') {
    return false;
  }

  try {
    // @ts-expect-error - Always assume that the file object has a buffer!
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileType = await fileTypeFromBuffer(buffer);

    return fileType?.mime === 'image/jpeg' || fileType?.mime === 'image/png';
  } catch (err) {
    console.error('File validation failed:', err);
    return false;
  }
};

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
      //for some reason the size of the file checking has to be async or else next js complains
      .refine(async (file) => file.size <= 5 * 1024 * 1024, {
        message: 'File size must be less than 5MB',
      }),
    z.string().url('Must be a Valid URL!').max(1000, {
      message: 'URL can only be a max of 1000 characters',
    }),
    z.string().base64().max(1000, {
      message: 'Base64 image can only be a max of 1000 characters',
    }),
  ]),
  cfTurnstileResponse: z.string().min(1, {
    message: 'Turnstile verification is required',
  }),
});

export async function handleFormSubmission(formData: FormData) {
  const raw = {
    username: formData.get('username'),
    name: formData.get('name'),
    profilePic: formData.get('profilePic'),
    cfTurnstileResponse: formData.get('cfTurnstileResponse'),
  };

  // Validate with Zod
  const result = await FormSchema.safeParseAsync(raw);
  if (!result.success) {
    throw Error(formatZodError(result.error));
  }

  const token = raw.cfTurnstileResponse;

  if (!token) {
    throw Error('CloudFlare Turnstile Token is required');
  }

  await turnstileVerify(token.toString());

  const session = await auth();

  const userID = session?.user?.id;
  if (!userID) throw Error('Expected User to be authenticated!');

  //upload file to server
  if (await isValidFile(raw.profilePic)) {
    const file = raw.profilePic as File;
    const arrayBuffer = await file.arrayBuffer();

    const buffer = Buffer.from(arrayBuffer);
    const uploadDir = path.join(process.cwd(), 'public/uploads');

    await fs.promises.mkdir(uploadDir, { recursive: true }).catch(() => {});

    const ext = path.extname(file.name);
    const uniqueName = `${userID}${ext}`;
    const uploadPath = path.join(uploadDir, uniqueName);

    await fs.promises.writeFile(uploadPath, buffer);

    const fileLocation = path.join(
      process.cwd(),
      `/public/uploads/${uniqueName}`
    );

    const webpLocation = path.join(
      process.cwd(),
      `/public/uploads/${userID}.webp`
    );

    //resize to webp with sharp
    await sharp(fileLocation)
      .resize({ width: 800 })
      .webp({ quality: 75 })
      .toFile(webpLocation);

    //Delete original file
    await fs.promises.unlink(fileLocation);

    result.data.profilePic = `${process.env.CURR_DOMAIN}/uploads/${userID}.webp`;

    //delete cached result from moderation
    redisClient.del(getCacheKey(result.data.profilePic));
  }

  const { username, name, profilePic } = result.data;
  const foundUser = await getUser(userID);

  const newUser: UserProfile = {
    _id: userID,
    username,
    name,
    pfpUrl: profilePic,
    rank: foundUser.rank,
  };

  const isProfileOk = await imageAndNameOk(
    newUser.pfpUrl,
    `${username}, ${name}`
  );

  if (!isProfileOk) {
    //delete image from server if it has bad content
    if (newUser.pfpUrl.includes(process.env.CURR_DOMAIN ?? 'mkmatch.world')) {
      const imageDir = path.join(
        process.cwd(),
        `public/uploads/${userID}.webp`
      );
      await fs.promises.unlink(imageDir);
    }
    throw Error(
      'Your Profile Picture, name, or username has been flagged for having harmful/offensive content'
    );
  }

  await editUser(newUser);
  return { success: true };
}

export async function handleUserDelete() {
  const session = await auth();

  const userID = session?.user?.id;
  if (!userID) throw Error('Expected User to be authenticated!');

  deleteUser(userID);
  await signOut({ redirect: false });
  redirect('/');
}
