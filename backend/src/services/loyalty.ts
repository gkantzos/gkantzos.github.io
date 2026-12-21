import { randomBytes } from 'node:crypto';
import { Types, type ClientSession } from 'mongoose';
import { tiersByPoints, rate } from '../config/achievements.js';
import { Booking, User } from '../models/index.js';
import { Failure } from '../middleware/http.js';
export async function profile(id: Types.ObjectId) {
  const [user, screenings] = await Promise.all([
    User.findById(id).lean().orFail(),
    Booking.distinct('showId', { userId: id, status: 'confirmed', showId: { $ne: null } }),
  ]);
  const points = user.points ?? 0;
  return {
    hasPassword: Boolean(user.passwordHash || user.password),
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    nickname: user.nickname ?? '',
    avatar: user.avatar ?? 'orbit',
    points,
    screeningsBooked: screenings.length,
    ticketsBooked: user.ticketsBooked ?? 0,
    claimedRewards: (user.claimedRewards ?? []).map(
      ({ rewardId, code, claimedAt, name, usedAt }) => ({
        rewardId,
        code,
        claimedAt,
        name,
        usedAt,
      }),
    ),
    achievements: tiersByPoints.map((t) => ({
      ...t,
      unlocked: points >= t.pointsRequired,
    })),
  };
}
export async function claim(id: Types.ObjectId, rewardId: string) {
  const tier = tiersByPoints.find((t) => t.id === rewardId);
  if (!tier) throw new Failure(404, 'Άγνωστο δώρο.');
  const code = 'MT-' + randomBytes(8).toString('hex').toUpperCase();
  const result = await User.updateOne(
    {
      _id: id,
      points: { $gte: tier.pointsRequired },
      'claimedRewards.rewardId': { $ne: rewardId },
    },
    {
      $push: {
        claimedRewards: {
          rewardId,
          code,
          name: tier.reward.name,
          claimedAt: new Date(),
        },
      },
    },
  );
  if (!result.matchedCount) throw new Failure(400, 'Το δώρο δεν είναι διαθέσιμο.');
  return profile(id);
}
export async function earn(
  session: ClientSession,
  id: Types.ObjectId,
  count: number,
  code?: string,
) {
  const user = await User.findById(id).session(session).lean().orFail();
  const before = user.points ?? 0;
  const pointsEarned = count * rate;
  const newAchievements = tiersByPoints.filter(
    (t) => before < t.pointsRequired && before + pointsEarned >= t.pointsRequired,
  );
  const reward = code ? user.claimedRewards?.find((r) => r.code === code && !r.usedAt) : undefined;
  const tier = tiersByPoints.find((t) => t.id === reward?.rewardId);
  if (code) {
    if (!reward || !tier || before < tier.pointsRequired)
      throw new Failure(400, 'Μη έγκυρο ή μη διαθέσιμο δώρο.');
    const used = await User.updateOne(
      { _id: id, claimedRewards: { $elemMatch: { code, usedAt: null } } },
      { $set: { 'claimedRewards.$.usedAt': new Date() } },
      { session },
    );
    if (!used.modifiedCount) throw new Failure(400, 'Το δώρο χρησιμοποιήθηκε.');
  }
  await User.updateOne(
    { _id: id },
    { $inc: { points: pointsEarned, ticketsBooked: count } },
    { session },
  );
  return {
    pointsEarned,
    newAchievements,
    rewardName: reward?.name,
    rewardId: reward?.rewardId,
  };
}
export async function reverse(
  session: ClientSession,
  id: Types.ObjectId,
  count: number,
  points: number,
  rewardId?: string | null,
) {
  const result = await User.updateOne(
    { _id: id, points: { $gte: points }, ticketsBooked: { $gte: count } },
    { $inc: { points: -points, ticketsBooked: -count } },
    { session },
  );
  if (!result.matchedCount) throw new Failure(422, 'Ελέγξτε το ιστορικό πόντων.');
  if (rewardId)
    await User.updateOne(
      { _id: id, 'claimedRewards.rewardId': rewardId },
      { $unset: { 'claimedRewards.$.usedAt': 1 } },
      { session },
    );
}
