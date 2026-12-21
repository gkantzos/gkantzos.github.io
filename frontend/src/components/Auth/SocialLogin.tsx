import { useEffect, useRef } from 'react';
import { Github, Chrome } from 'lucide-react';
import { API_BASE } from '../../config/api';
import { Button } from '../ui';
import styles from './SocialLogin.module.css';

const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');

type Props = {
  loading: boolean;
  busy: (value: boolean) => void;
  error: (message: string) => void;
  done: (email: string, token: string) => void;
};

export default function SocialLogin({ loading, busy, error, done }: Props) {
  const cancel = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancel.current?.(), []);

  async function start(provider: 'google' | 'github') {
    const popup = window.open('', '_blank', 'popup,width=520,height=680');
    if (!popup) return error('Επίτρεψε τα αναδυόμενα παράθυρα και δοκίμασε ξανά.');
    popup.opener = null;
    const controller = new AbortController();
    const { signal } = controller;
    cancel.current = () => controller.abort();
    busy(true);
    error('');
    const timeout = window.setTimeout(() => {
      error('Η σύνδεση έληξε. Δοκίμασε ξανά.');
      busy(false);
      controller.abort();
    }, 180000);
    const url = API_BASE + '/api/auth/oauth/' + provider;
    async function request(body?: object) {
      const result = await fetch(url, {
        signal,
        ...(body
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {}),
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error);
      return data;
    }
    let channel: BroadcastChannel | undefined;
    let poll: number | undefined;
    try {
      const { id, redirect } = await request();
      if (new URL(redirect).origin !== window.location.origin)
        throw new Error('Λάθος διεύθυνση επιστροφής.');
      const state = random(),
        verifier = random();
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      const challenge = btoa(
        Array.from(new Uint8Array(digest), (b) => String.fromCharCode(b)).join(''),
      )
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      if (signal.aborted) return;
      const google = provider === 'google';
      const params = new URLSearchParams({
        client_id: id,
        redirect_uri: redirect,
        state,
        response_type: 'code',
        scope: google ? 'openid email' : 'user:email',
        code_challenge: challenge,
        code_challenge_method: 'S256',
      });
      channel = new BroadcastChannel('movietime-' + state);
      const code = await new Promise<string>((resolve, reject) => {
        signal.addEventListener('abort', () => reject(), { once: true });
        channel!.onmessage = ({ data }) => {
          if (data?.state === state) data.code ? resolve(data.code) : reject();
        };
        poll = window.setInterval(() => {
          if (popup.closed) reject();
        }, 1200);
        popup.location.href =
          (google
            ? 'https://accounts.google.com/o/oauth2/v2/auth?'
            : 'https://github.com/login/oauth/authorize?') + params;
      });
      const data = await request({ code, verifier });
      if (!signal.aborted) done(data.email, data.token);
    } catch (e) {
      if (!signal.aborted) error(e instanceof Error ? e.message : 'Η σύνδεση ακυρώθηκε.');
    } finally {
      clearTimeout(timeout);
      clearInterval(poll);
      channel?.close();
      popup.close();
      if (!signal.aborted) busy(false);
    }
  }
  return (
    <div className={styles.social}>
      <Button disabled={loading} onClick={() => start('google')}>
        <Chrome size={18} />
        Google
      </Button>
      <Button disabled={loading} onClick={() => start('github')}>
        <Github size={18} />
        GitHub
      </Button>
    </div>
  );
}
