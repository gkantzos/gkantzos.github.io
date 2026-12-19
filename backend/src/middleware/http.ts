import type { RequestHandler, ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
    public show?: unknown,
  ) {
    super(message);
  }
}
export const secret = () => {
  const key = process.env.JWT_SECRET;
  if (!key || Buffer.byteLength(key) < 32)
    throw Error("Set a random JWT_SECRET of at least 32 bytes");
  return key;
};
export const authenticate =
  (optional = false): RequestHandler =>
  async (req, res, next) => {
    if (optional && req.headers.authorization === undefined) return next();
    const denied = new Failure(401, "Απαιτείται σύνδεση.");
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw denied;
    let data;
    try {
      data = jwt.verify(token, secret(), {
        algorithms: ["HS256"],
        issuer: "movietime",
      });
    } catch {
      throw denied;
    }
    if (typeof data === "string" || !data.sub) throw denied;
    const user = await User.findById(data.sub).lean();
    if (
      !user ||
      !(user.isVerified ?? user.verified) ||
      (user.sessionVersion ?? 0) !== data.v
    )
      throw denied;
    res.locals.user = user;
    next();
  };
export const errors: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof Failure)
    return void res
      .status(err.status)
      .json({ error: err.message, show: err.show });
  if (err instanceof ZodError || err.status === 400 || err.status === 413)
    return void res.status(400).json({ error: "Μη έγκυρα στοιχεία." });
  console.error("Request failed", err.name, err.code);
  res.status(500).json({ error: "Σφάλμα διακομιστή." });
};
