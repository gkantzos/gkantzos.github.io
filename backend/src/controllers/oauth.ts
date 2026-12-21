import type { RequestHandler } from 'express';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { Failure } from '../middleware/http.js';
import { User } from '../models/index.js';
import { tokenFor } from './auth.js';

function config(name: unknown) {
  const provider = z.enum(['google', 'github']).parse(name);
  const prefix = provider.toUpperCase() + '_LOGIN_';
  const id = process.env[prefix + 'CLIENT_ID'];
  const secret = process.env[prefix + 'CLIENT_SECRET'];
  if (!id || !secret)
    throw new Failure(503, 'Η σύνδεση με αυτόν τον πάροχο δεν έχει ρυθμιστεί ακόμη.');
  const redirect =
    (process.env.RENDER || process.env.NODE_ENV === 'production'
      ? 'https://gkantzos.github.io'
      : 'http://localhost:3000') + '/oauth.html';
  return { id, secret, redirect, google: provider === 'google' };
}

export const options: RequestHandler = (req, res) => {
  const { id, redirect } = config(req.params.provider);
  res.json({ id, redirect });
};

const denied = () => new Failure(401, 'Η ταυτοποίηση απέτυχε. Χρειάζεται επαληθευμένο email.');
async function read(url: string, init: RequestInit) {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!response.ok) throw denied();
    return await response.json();
  } catch {
    throw denied();
  }
}

export const exchange: RequestHandler = async (req, res) => {
  const { id, secret, redirect, google } = config(req.params.provider);
  const { code, verifier } = z
    .object({
      code: z.string().min(1).max(2048),
      verifier: z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/),
    })
    .parse(req.body);
  const token = await read(
    google ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token',
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: id,
        client_secret: secret,
        code,
        redirect_uri: redirect,
        code_verifier: verifier,
        grant_type: 'authorization_code',
      }),
    },
  );
  if (typeof token.access_token !== 'string' || !token.access_token) throw denied();
  const headers = {
    Authorization: 'Bearer ' + token.access_token,
    Accept: 'application/json',
    'User-Agent': 'MovieTime',
  };
  const profile = await read(
    google ? 'https://openidconnect.googleapis.com/v1/userinfo' : 'https://api.github.com/user',
    { headers },
  );
  const primary = google
    ? profile.email_verified === true && profile.email
    : (await read('https://api.github.com/user/emails', { headers })).find(
        (item: any) => item.primary === true && item.verified === true,
      )?.email;
  const parsed = z.string().trim().toLowerCase().email().max(254).safeParse(primary);
  const subject = google ? profile.sub : Number.isSafeInteger(profile.id) && String(profile.id);
  if (!parsed.success || typeof subject !== 'string' || !subject) throw denied();
  const email = parsed.data;
  const socialId = (google ? 'google:' : 'github:') + subject;
  let user = await User.findOne({ socialId });
  const conflict = () =>
    new Failure(409, 'Υπάρχει ήδη λογαριασμός. Χρησιμοποίησε την αρχική μέθοδο σύνδεσης.');
  if (!user) {
    if (await User.exists({ email })) throw conflict();
    try {
      user = await User.create({
        _id: createHash('sha256')
          .update('movietime-user:' + email)
          .digest('hex')
          .slice(0, 24),
        email,
        socialId,
        isVerified: true,
        createdAt: new Date(),
      });
    } catch (error: any) {
      if (error.code === 11000) throw conflict();
      throw error;
    }
  }
  if (!user.isVerified || user.email !== email) throw denied();
  res.set('Cache-Control', 'no-store').json(tokenFor(user));
};
