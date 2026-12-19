import { DateTime } from "luxon";
import { z } from "zod";
export const movie = z.coerce.number().int().positive().safe();
export const cinema = z.enum(["StarAvenue", "CinemaBlvd"]);
export const objectId = z.string().regex(/^[\da-f]{24}$/i);
export const layouts = {
  StarAvenue: { seats: 306, halls: 9, zone: "America/Los_Angeles" },
  CinemaBlvd: { seats: 272, halls: 8, zone: "America/New_York" },
};
export function future(show: { cinemaId: string; date: string; time: string }) {
  const zone = layouts[cinema.parse(show.cinemaId)].zone;
  return (
    DateTime.fromISO(show.date + "T" + show.time, { zone }).toMillis() >
    Date.now()
  );
}
