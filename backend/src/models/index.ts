import { Schema, model, Types } from 'mongoose';
const options = {
  autoIndex: false,
  autoCreate: false,
  versionKey: false,
} as const;
const challenge = { digest: String, expires: Date, attempts: Number };
export const User = model(
  'User',
  new Schema(
    {
      email: { type: String, required: true },
      firstName: String,
      lastName: String,
      nickname: String,
      avatar: String,
      socialId: String,
      passwordHash: String,
      password: String,
      isVerified: Boolean,
      verified: Boolean,
      verification: challenge,
      recovery: challenge,
      sessionVersion: Number,
      favoriteMovieIds: [Number],
      points: Number,
      ticketsBooked: Number,
      unlockedAchievements: [String],
      claimedRewards: [
        new Schema(
          {
            rewardId: String,
            code: String,
            name: String,
            claimedAt: Date,
            usedAt: Date,
          },
          { _id: false },
        ),
      ],
      createdAt: Date,
    },
    options,
  ),
  'users',
);
export const Show = model(
  'Show',
  new Schema(
    {
      movieId: { type: Number, required: true },
      cinemaId: { type: String, required: true },
      date: { type: String, required: true },
      time: { type: String, required: true },
      hall: { type: String, required: true },
      seats: [Boolean],
    },
    options,
  ),
  'shows',
);
export const Booking = model(
  'Booking',
  new Schema(
    {
      userId: Types.ObjectId,
      showId: Types.ObjectId,
      movieId: Number,
      movieTitle: String,
      cinemaId: String,
      date: String,
      time: String,
      hall: String,
      seatIndexes: [Number],
      rewardName: String,
      rewardId: String,
      pointsEarned: Number,
      status: String,
      createdAt: Date,
      cancelledAt: Date,
    },
    options,
  ),
  'bookings',
);
