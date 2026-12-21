import test from 'node:test';
import assert from 'node:assert/strict';
import { gmailMailer } from '../src/services/gmail.js';
const config = {
  clientId: 'test',
  clientSecret: 'secret',
  refreshToken: 'refresh',
  from: 'sender@example.com',
};

for (const purpose of ['verification', 'recovery'] as const) {
  test('Gmail ' + purpose, async () => {
    const calls: string[] = [];
    const send = gmailMailer(config, async (url, init) => {
      calls.push(String(url));
      if (calls.length === 1) {
        assert.equal((init!.body as URLSearchParams).get('refresh_token'), 'refresh');
        return Response.json({ access_token: 'access' });
      }
      assert.equal(new Headers(init!.headers).get('authorization'), 'Bearer access');
      const raw = JSON.parse(String(init!.body)).raw;
      const mime = Buffer.from(raw, 'base64url').toString();
      assert.match(mime, /To: user@example.com/);
      assert.match(mime, /From: MovieTime <sender@example.com>/);
      const body = mime.split('\r\n\r\n').slice(1).join('\r\n\r\n');
      const text = mime.includes('Encoding: base64')
        ? Buffer.from(body, 'base64').toString()
        : body.replace(/=\r\n/g, '');
      assert.ok(text.includes('012345'));
      return Response.json({ id: 'test' });
    });
    await send('user@example.com', '012345', purpose);
    assert.deepEqual(calls, [
      'https://oauth2.googleapis.com/token',
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    ]);
  });
}
test('OAuth failure stops delivery', async () => {
  let count = 0;
  const send = gmailMailer(config, async () => {
    count++;
    return new Response(null, { status: 401 });
  });
  await assert.rejects(send('user@example.com', '123456', 'verification'), { status: 503 });
  assert.equal(count, 1);
});
