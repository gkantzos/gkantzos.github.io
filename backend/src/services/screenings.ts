import { DateTime } from "luxon";
import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { Show } from "../models/index.js";
import { cinema, layouts } from "../config/cinemas.js";
import { Failure } from "../middleware/http.js";
import { z } from "zod";
const schedule = z.object({
  days: z.number().int().min(1).max(31),
  times: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
    .min(1)
    .max(12),
  hallPrefix: z.string().max(30),
});
const running = new Map<number, Promise<void>>();
export function pending(movieId: number) {
  return running.get(movieId);
}
export function seed(movieId: number, releaseDate: string) {
  const active = pending(movieId);
  if (active) return active;
  const job = generate(movieId, releaseDate).finally(() =>
    running.delete(movieId),
  );
  running.set(movieId, job);
  return job;
}
async function generate(movieId: number, releaseDate: string) {
  const { days, times, hallPrefix } = schedule.parse({
    days: 7,
    times: ["14:00", "18:00", "22:00"],
    hallPrefix: "Hall ",
  });
  for (const cinemaId of cinema.options) {
    const { zone, seats, halls } = layouts[cinemaId];
    const today = DateTime.now().setZone(zone).startOf("day");
    const release = DateTime.fromISO(releaseDate, { zone });
    if (!release.isValid) throw new Failure(400, "Μη έγκυρη ημερομηνία.");
    const start = DateTime.max(today, release);
    const end = start.plus({ days }).toISODate()!;
    const filter = { cinemaId, date: { $gte: start.toISODate()!, $lt: end } };
    const existing = await Show.find(filter, "date time hall movieId").lean();
    for (let day = 0; day < days; day++)
      for (const time of new Set(times)) {
        const date = start.plus({ days: day }).toISODate()!;
        if (
          DateTime.fromISO(date + "T" + time, { zone }).toMillis() <= Date.now()
        )
          continue;
        const slot = existing.filter((s) => s.date === date && s.time === time);
        if (slot.some((s) => s.movieId === movieId)) continue;
        for (let i = 0; i < halls; i++) {
          const hall = hallPrefix + (((movieId + i) % halls) + 1);
          if (slot.some((s) => s.hall === hall)) continue;
          const identity = { cinemaId, date, time, hall };
          const _id = new Types.ObjectId(
            createHash("sha256")
              .update(JSON.stringify(identity))
              .digest()
              .subarray(0, 12),
          );
          try {
            const saved = await Show.findOneAndUpdate(
              identity,
              {
                $setOnInsert: { _id, movieId, seats: Array(seats).fill(true) },
              },
              { upsert: true, returnDocument: "after" },
            ).lean();
            if (saved?.movieId === movieId) break;
          } catch (e: any) {
            if (e.code !== 11000) throw e;
            const winner = await Show.findOne(identity).lean();
            if (!winner) throw e;
            if (winner.movieId === movieId) break;
          }
        }
      }
  }
}
