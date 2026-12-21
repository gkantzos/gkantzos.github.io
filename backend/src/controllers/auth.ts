import { personal } from "../config/personal.js";
import type { RequestHandler } from "express";
import { randomInt, createHmac, createHash } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User } from "../models/index.js";
import { Failure, secret } from "../middleware/http.js";
import { mailer } from "../services/email.js";

const address = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});
function newPassword(body: unknown) {
  const { password } = z.object({password: z.string()}).parse(body);
  if (Array.from(password).length < 8)
    throw new Failure(400, "Ο κωδικός είναι πολύ μικρός. Χρειάζονται τουλάχιστον 8 χαρακτήρες.");
  if (Buffer.byteLength(password) > 72)
    throw new Failure(400, "Ο κωδικός ξεπερνά τα 72 bytes. Μείωσε το μήκος του.");
  return password;
}
const digest = (email: string, kind: string, code: string) =>
  createHmac("sha256", secret())
    .update([email, kind, code].join("|"))
    .digest("hex");
const invalid = new Failure(400, "Ο κωδικός είναι άκυρος ή έληξε.");
export const tokenFor = (user: {
  email: string;
  _id: unknown;
  sessionVersion?: number | null;
}) => ({
  email: user.email,
  token: jwt.sign({ v: user.sessionVersion ?? 0 }, secret(), {
    subject: String(user._id),
    issuer: "movietime",
    expiresIn: "1d",
  }),
});
export const issue =
  (kind: "verification" | "recovery"): RequestHandler =>
  async (req, res) => {
    const { email } = address.parse(req.body);
    const register = kind === "verification";
    const pass = register ? newPassword(req.body) : null;
    const details = register ? personal.partial().parse(req.body.profile ?? {}) : {};
    const send = mailer();
    const code = randomInt(1000000).toString().padStart(6, "0");
    const challenge = {
      digest: digest(email, kind, code),
      expires: new Date(Date.now() + 600000),
      attempts: 0,
    };
    const user = await User.findOne({ email }).lean();
    let deliver = false;
    if (register && pass) {
      const passwordHash = await bcrypt.hash(pass, 12);
      if (!user) {
        try {
          await User.create({
            _id: createHash("sha256")
              .update("movietime-user:" + email)
              .digest("hex")
              .slice(0, 24),
            email,
            ...details,
            passwordHash,
            isVerified: false,
            verification: challenge,
            createdAt: new Date(),
          });
          deliver = true;
        } catch (e: any) {
          if (e.code !== 11000) throw e;
        }
      } else if (
        user.isVerified === false &&
        !user.verified &&
        user.verification?.digest
      ) {
        const result = await User.updateOne(
          {
            _id: user._id,
            isVerified: false,
            "verification.digest": user.verification.digest,
          },
          { $set: { firstName:"", lastName:"", nickname:"", avatar:"orbit", ...details, passwordHash, verification: challenge } },
        );
        deliver = !!result.matchedCount;
      }
    } else if (!register && user && (user.isVerified ?? user.verified)) {
      await User.updateOne(
        { _id: user._id },
        { $set: { recovery: challenge } },
      );
      deliver = true;
    }
    if (deliver) await send(email, code, kind);
    res.json({
      message: "Εφόσον είναι δυνατή η αποστολή, ελέγξτε το email σας.",
    });
  };
export const complete =
  (kind: "verification" | "recovery"): RequestHandler =>
  async (req, res) => {
    const { email, code } = address
      .extend({ code: z.string().regex(/^\d{6}$/) })
      .parse(req.body);
    const reset = kind === "recovery";
    const pass = reset ? newPassword(req.body) : null;
    const key = kind + ".digest";
    const value = digest(email, kind, code);
    const filter = {
      email,
      [kind + ".expires"]: { $gt: new Date() },
      [kind + ".attempts"]: { $lt: 5 },
    };
    const candidate = await User.findOne({ ...filter, [key]: value }).lean();
    if (!candidate) {
      await User.updateOne(
        { ...filter, [key]: { $ne: value } },
        { $inc: { [kind + ".attempts"]: 1 } },
      );
      throw invalid;
    }
    const update = pass
      ? {
          $set: {
            [candidate.passwordHash ? "passwordHash" : "password"]:
              await bcrypt.hash(pass, 12),
          },
          $inc: { sessionVersion: 1 },
          $unset: { recovery: 1 },
        }
      : { $set: { isVerified: true }, $unset: { verification: 1 } };
    const user = await User.findOneAndUpdate(
      { ...filter, [key]: value, _id: candidate._id },
      update,
      { returnDocument: "after" },
    ).lean();
    if (!user) throw invalid;
    res.json(reset ? { message: "Ο κωδικός άλλαξε." } : tokenFor(user));
  };
export const login: RequestHandler = async (req, res) => {
  const { email, password } = address
    .extend({ password: z.string().min(1).max(256) })
    .parse(req.body);
  const user = await User.findOne({ email }).lean();
  const hash = user?.passwordHash || user?.password;
  const valid = await bcrypt.compare(
    password,
    hash || "$2b$12$" + "A".repeat(53),
  );
  if (!user || !hash || !valid || !(user.isVerified ?? user.verified))
    throw new Failure(
      401,
      "Ελέγξτε τα στοιχεία και την επαλήθευση του λογαριασμού σας.",
    );
  res.json(tokenFor(user));
};
