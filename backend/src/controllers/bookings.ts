import mongoose from "mongoose";
import { z } from "zod";
import type { RequestHandler } from "express";
import { Booking, Show } from "../models/index.js";
import { future, cinema, layouts, objectId } from "../config/cinemas.js";
import { Failure } from "../middleware/http.js";
import { earn, reverse } from "../services/loyalty.js";
const publicShow = "movieId cinemaId date time hall seats";
const publicBooking =
  "movieTitle cinemaId date time hall seatIndexes rewardName status";
const body = z.object({
  seatIndexes: z
    .array(z.number().int().min(0).max(305))
    .min(1)
    .max(306)
    .refine((a) => a.length === new Set(a).size),
  movieId: z.number().int().positive().optional(),
  movieTitle: z.string().trim().min(1).max(500).optional(),
  rewardCode: z.string().trim().min(1).max(128).optional(),
});
export const book: RequestHandler = async (req, res) => {
  const _id = objectId.parse(req.params.id);
  const { seatIndexes, movieId, movieTitle, rewardCode } = body.parse(req.body);
  const userId = res.locals.user?._id;
  if (!userId && rewardCode) throw new Failure(401, "Απαιτείται σύνδεση.");
  const result = await mongoose.connection.transaction(async (session) => {
    const original = await Show.findById(_id, publicShow)
      .session(session)
      .lean();
    if (!original) throw new Failure(404, "Δεν βρέθηκε προβολή.");
    const { cinemaId, date, time, hall } = original;
    const capacity = layouts[cinema.parse(cinemaId)].seats;
    if (
      !future(original) ||
      (movieId !== undefined && movieId !== original.movieId) ||
      seatIndexes.some((i) => i >= capacity || i >= original.seats.length)
    )
      throw new Failure(400, "Μη έγκυρη προβολή ή θέση.");
    const fields = (value: boolean) =>
      Object.fromEntries(seatIndexes.map((i) => ["seats." + i, value]));
    const show = await Show.findOneAndUpdate(
      { _id, ...fields(true) },
      { $set: fields(false) },
      { session, returnDocument: "after" },
    )
      .select(publicShow)
      .lean();
    if (!show)
      throw new Failure(
        409,
        "Μία ή περισσότερες θέσεις έχουν ήδη κρατηθεί.",
        original,
      );
    const loyalty = userId
      ? await earn(session, userId, seatIndexes.length, rewardCode)
      : null;
    await Booking.create(
      [
        {
          userId: userId ?? null,
          showId: show._id,
          cinemaId,
          date,
          time,
          hall,
          seatIndexes,
          movieId: show.movieId,
          movieTitle: movieTitle ?? String(show.movieId),
          createdAt: new Date(),
          status: "confirmed",
          rewardName: loyalty?.rewardName,
          rewardId: loyalty?.rewardId,
          pointsEarned: loyalty?.pointsEarned,
        },
      ],
      { session },
    );
    return {
      show,
      newAchievements: loyalty?.newAchievements ?? [],
      milestoneRewards: [],
      redeemedReward: loyalty?.rewardName,
    };
  });
  res.status(201).json(result);
};
export const history: RequestHandler = async (req, res) => {
  res.json({
    bookings: await Booking.find({ userId: res.locals.user._id }, publicBooking)
      .sort({ createdAt: -1 })
      .lean(),
  });
};
export const cancel: RequestHandler = async (req, res) => {
  const _id = objectId.parse(req.params.id);
  const userId = res.locals.user._id;
  const booking = await mongoose.connection.transaction(async (session) => {
    const item = await Booking.findOne({ _id, userId }).session(session).lean();
    if (!item) throw new Failure(404, "Δεν βρέθηκε κράτηση.");
    const invalid = new Failure(
      422,
      "Δεν είναι δυνατή η ακύρωση της κράτησης.",
    );
    if (
      item.status !== "confirmed" ||
      !item.showId ||
      !item.seatIndexes?.length ||
      !item.seatIndexes.every((i) => Number.isInteger(i) && i >= 0 && i < 306)
    )
      throw invalid;
    const show = await Show.findById(item.showId).session(session).lean();
    if (
      !show ||
      !future(show) ||
      item.date !== show.date ||
      item.time !== show.time ||
      item.hall !== show.hall ||
      item.cinemaId !== show.cinemaId ||
      item.movieId !== show.movieId ||
      item.seatIndexes.some((i) => show.seats[i] !== false)
    )
      throw invalid;
    const other = await Booking.exists({
      _id: { $ne: item._id },
      showId: show._id,
      status: "confirmed",
      seatIndexes: { $in: item.seatIndexes },
    }).session(session);
    if (other) throw invalid;
    await Show.updateOne(
      { _id: show._id },
      {
        $set: Object.fromEntries(
          item.seatIndexes.map((i) => ["seats." + i, true]),
        ),
      },
      { session },
    );
    if (item.pointsEarned != null)
      await reverse(
        session,
        userId,
        item.seatIndexes.length,
        item.pointsEarned,
        item.rewardId,
      );
    return Booking.findOneAndUpdate(
      { _id, userId, status: "confirmed" },
      { $set: { status: "cancelled", cancelledAt: new Date() } },
      { returnDocument: "after", session },
    )
      .select(publicBooking)
      .lean()
      .orFail();
  });
  res.json({ booking });
};
