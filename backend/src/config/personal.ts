import { z } from 'zod';
const name = z.string().trim().max(60);
export const personal = z
  .object({
    firstName: name,
    lastName: name,
    nickname: z.string().trim().max(30),
    avatar: z.enum([
      'orbit',
      'noir',
      'luna',
      'ember',
      'boo',
      'rex',
      'panda',
      'wizard',
      'bunny',
      'pirate',
      'alien',
      'popcorn',
    ]),
  })
  .strict();
