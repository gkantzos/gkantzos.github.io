import type { RequestHandler } from "express";
import { z } from "zod";
import { Show } from "../models/index.js";
import { cinema, movie, future } from "../config/cinemas.js";
import { seed, pending } from "../services/screenings.js";
export const generate: RequestHandler = async (req, res) => {
  const id = movie.parse(req.params.movieId);
  const { releaseDate } = z
    .object({ releaseDate: z.iso.date() })
    .parse(req.body);
  await seed(id, releaseDate);
  res.json({ success: true });
};
export const shows: RequestHandler = async (req, res) => {
  const { movieId, cinema: cinemaId } = z
    .object({ movieId: movie, cinema })
    .parse(req.query);
  await pending(movieId);
  const list = await Show.find(
    { movieId, cinemaId },
    "movieId cinemaId date time hall seats",
  )
    .sort({ date: 1, time: 1 })
    .lean();
  res.json({ shows: list.filter(future) });
};
