import { personal } from "../config/personal.js";
import type { RequestHandler } from "express";
import { movie } from "../config/cinemas.js";
import { User } from "../models/index.js";
import { profile, claim } from "../services/loyalty.js";
export const getProfile: RequestHandler = async (req, res) => {
  res.json(await profile(res.locals.user._id));
};
export const claimReward: RequestHandler = async (req, res) => {
  res.json({
    profile: await claim(res.locals.user._id, String(req.params.id)),
  });
};
export const favorites: RequestHandler = async (req, res) => {
  let ids = res.locals.user.favoriteMovieIds;
  if (req.method !== "GET") {
    const item = { favoriteMovieIds: movie.parse(req.params.id) };
    const updated = await User.findByIdAndUpdate(
      res.locals.user._id,
      req.method === "POST" ? { $addToSet: item } : { $pull: item },
      { returnDocument: "after" },
    )
      .lean()
      .orFail();
    ids = updated.favoriteMovieIds;
  }
  res.json({ favoriteMovieIds: ids ?? [] });
};

export const updateProfile: RequestHandler = async (req, res) => {
  const fields = personal.parse(req.body);
  await User.findByIdAndUpdate(res.locals.user._id, { $set: fields }).orFail();
  res.json(fields);
};
