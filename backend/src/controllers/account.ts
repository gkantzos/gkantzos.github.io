import type { Types } from 'mongoose';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { Failure } from '../middleware/http.js';
import { newPassword, tokenFor } from './auth.js';
import { personal } from '../config/personal.js';
import type { RequestHandler } from 'express';
import { movie } from '../config/cinemas.js';
import { User } from '../models/index.js';
import { profile, claim } from '../services/loyalty.js';
export const getProfile: RequestHandler = async (_req, res) => {
  res.json(await profile(res.locals.user._id));
};
export const claimReward: RequestHandler = async (req, res) => {
  res.json({
    profile: await claim(res.locals.user._id, String(req.params.id)),
  });
};
export const favorites: RequestHandler = async (req, res) => {
  let ids = res.locals.user.favoriteMovieIds;
  if (req.method !== 'GET') {
    const item = { favoriteMovieIds: movie.parse(req.params.id) };
    const updated = await User.findByIdAndUpdate(
      res.locals.user._id,
      req.method === 'POST' ? { $addToSet: item } : { $pull: item },
      { returnDocument: 'after' },
    )
      .lean()
      .orFail();
    ids = updated.favoriteMovieIds;
  }
  res.json({ favoriteMovieIds: ids ?? [] });
};

const currentPassword = z.string().min(1).max(256);
type Account = {
  _id: Types.ObjectId;
  sessionVersion?: number | null;
  passwordHash?: string | null;
  password?: string | null;
};

async function confirm(user: Account, password: string) {
  const hash = user.passwordHash || user.password;
  if (!hash) throw new Failure(403, 'Όρισε πρώτα κωδικό MovieTime μέσω της επαναφοράς κωδικού.');
  if (Buffer.byteLength(password) > 72 || !(await bcrypt.compare(password, hash)))
    throw new Failure(403, 'Ο τρέχων κωδικός δεν είναι σωστός.');
  return {
    _id: user._id,
    sessionVersion: user.sessionVersion ?? null,
    [user.passwordHash ? 'passwordHash' : 'password']: hash,
  };
}

const stale = () => new Failure(409, 'Ο λογαριασμός άλλαξε. Συνδέσου ξανά.');
const avatarOnly = personal.pick({ avatar: true }).strict();
export const updateProfile: RequestHandler = async (req, res) => {
  const avatar = avatarOnly.safeParse(req.body);
  if (avatar.success) {
    const result = await User.updateOne({ _id: res.locals.user._id }, { $set: avatar.data });
    if (!result.matchedCount) throw stale();
    res.json(avatar.data);
    return;
  }
  const { currentPassword: password, ...fields } = personal
    .extend({ currentPassword })
    .parse(req.body);
  const filter = await confirm(res.locals.user, password);
  const result = await User.updateOne(filter, { $set: fields });
  if (!result.matchedCount) throw stale();
  res.json(fields);
};

export const changePassword: RequestHandler = async (req, res) => {
  const input = z.object({ currentPassword, newPassword: z.string() }).strict().parse(req.body);
  const filter = await confirm(res.locals.user, input.currentPassword);
  const password = newPassword({ password: input.newPassword });
  if (password === input.currentPassword) throw new Failure(400, 'Διάλεξε διαφορετικό νέο κωδικό.');
  const user = await User.findOneAndUpdate(
    filter,
    {
      $set: { passwordHash: await bcrypt.hash(password, 12) },
      $unset: { password: 1, recovery: 1 },
      $inc: { sessionVersion: 1 },
    },
    { returnDocument: 'after' },
  ).lean();
  if (!user) throw stale();
  res.set('Cache-Control', 'no-store').json(tokenFor(user));
};
