import nodemailer from 'nodemailer';
import { z } from 'zod';
import { Failure } from '../middleware/http.js';
import { configureEmail, type Mailer } from './email.js';
import { setupSMTP } from './smtp.js';

const composer = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: 'windows',
});

export function gmailMailer(
  config: { clientId: string; clientSecret: string; refreshToken: string; from: string },
  request: typeof fetch = fetch,
): Mailer {
  return async (to, code, purpose) => {
    const subject = purpose === 'verification' ? 'Επαλήθευση email' : 'Επαναφορά κωδικού';
    const message = await composer.sendMail({
      from: { name: 'MovieTime', address: config.from },
      to: z.email().parse(to),
      subject: 'MovieTime | ' + subject,
      text:
        'MovieTime — ' +
        subject +
        '\n\nΚωδικός: ' +
        code +
        '\nΙσχύει για 10 λεπτά. Μην τον κοινοποιήσετε σε κανέναν.',
    });
    let stage = 'OAuth';
    try {
      const token = await request('https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: config.clientSecret,
          refresh_token: config.refreshToken,
          grant_type: 'refresh_token',
        }),
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      });
      if (!token.ok) throw new Error(String(token.status));
      const { access_token } = z
        .object({ access_token: z.string().min(1) })
        .parse(await token.json());
      stage = 'send';
      const sent = await request('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: message.message.toString('base64url') }),
        signal: AbortSignal.timeout(15000),
        redirect: 'error',
      });
      if (!sent.ok) throw new Error(String(sent.status));
    } catch (error) {
      const status =
        error instanceof Error && /^\d{3}$/.test(error.message) ? error.message : 'request error';
      console.error('Gmail API', stage, status);
      throw new Failure(503, 'Η αποστολή email απέτυχε. Δοκιμάστε ξανά σε λίγο.');
    }
  };
}

export function setupEmail() {
  const {
    GMAIL_CLIENT_ID: clientId,
    GMAIL_CLIENT_SECRET: clientSecret,
    GMAIL_REFRESH_TOKEN: refreshToken,
    GMAIL_FROM: from,
  } = process.env;
  if (clientId && clientSecret && refreshToken && from && z.email().safeParse(from).success) {
    configureEmail(gmailMailer({ clientId, clientSecret, refreshToken, from }));
    console.log('Gmail API configured');
  } else if (process.env.RENDER || clientId || clientSecret || refreshToken || from) {
    console.warn('Gmail API configuration incomplete. Registration and recovery unavailable.');
  } else {
    setupSMTP();
  }
}
