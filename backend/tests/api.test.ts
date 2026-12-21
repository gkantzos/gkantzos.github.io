import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connect } from '../src/config/database.js';
import { configureEmail } from '../src/services/email.js';
import { Show, Booking, User } from '../src/models/index.js';
import { randomBytes } from 'node:crypto';

test('MovieTime API', async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const replica = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    instanceOpts: [{ launchTimeout: 90000 }],
  });
  t.after(async () => {
    await mongoose.disconnect();
    await replica.stop();
  });
  await connect(replica.getUri());
  await Promise.all([User.createCollection(), Show.createCollection(), Booking.createCollection()]);
  const api = request(app);
  let code = '',
    auth = '',
    showId = '';
  const account = { email: 'test@example.com', password: 'Movie!23' };
  configureEmail(async (_, c) => {
    code = c;
  });
  await t.test('specific password feedback', async () => {
    for (const [password, message] of [
      ['1234567', '8 χαρακτήρες'],
      ['a'.repeat(73), '72 χαρακτήρες'],
      ['Movie123🎬', 'λατινικά'],
      ['Κωδικός123', 'λατινικά'],
    ]) {
      const path = message === 'λατινικά' ? 'reset-password' : 'register';
      const result = await api
        .post('/api/auth/' + path)
        .send({ ...account, password, code: '000000' })
        .expect(400);
      assert.ok(result.body.error.includes(message));
    }
  });
  await t.test('verification, login, reset and JWT revocation', async () => {
    await api.post('/api/auth/register').send(account).expect(200);
    assert.match(code, /^\d{6}$/);
    const verify = () => api.post('/api/auth/verify').send({ email: account.email, code });
    const result = await verify().expect(200);
    await verify().expect(400);
    await api.post('/api/auth/forgot-password').send({ email: account.email }).expect(200);
    account.password += 'changed';
    await api
      .post('/api/auth/reset-password')
      .send({ ...account, code })
      .expect(200);
    await api
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer ' + result.body.token)
      .expect(401);
    auth = 'Bearer ' + (await api.post('/api/auth/login').send(account).expect(200)).body.token;
  });
  const signed = (r: any) => r.set('Authorization', auth);
  await t.test('profile editing and field restrictions', async () => {
    const url = '/api/auth/profile';
    const fields = { firstName: 'Άννα', lastName: 'Κ.', nickname: 'Cine', avatar: 'boo' };
    await api.patch(url).send({ avatar: 'boo' }).expect(401);
    await signed(api.patch(url)).send(fields).expect(400);
    await signed(api.patch(url))
      .send({ ...fields, currentPassword: 'wrong' })
      .expect(403);
    const confirmed = { ...fields, currentPassword: account.password };
    await signed(api.patch(url))
      .send({ ...confirmed, points: 500 })
      .expect(400);
    await signed(api.patch(url)).send({ avatar: 'bad' }).expect(400);
    const avatars = [
      'orbit',
      'noir',
      'luna',
      'ember',
      'rex',
      'panda',
      'wizard',
      'bunny',
      'pirate',
      'alien',
      'popcorn',
      'boo',
    ];
    await signed(api.patch(url))
      .send({ ...confirmed, avatar: avatars[0] })
      .expect(200);
    for (const avatar of avatars.slice(1)) {
      await signed(api.patch(url)).send({ avatar }).expect(200);
      assert.equal((await signed(api.get(url))).body.avatar, avatar);
    }

    const { body } = await signed(api.get(url)).expect(200);
    for (const [k, v] of Object.entries(fields)) assert.equal(body[k], v);
  });
  await t.test('password confirmation and rotation', async () => {
    const change = (currentPassword: string, newPassword: string) =>
      signed(api.patch('/api/auth/password')).send({ currentPassword, newPassword });
    const next = 'Movie_!9'.repeat(9);
    await api
      .post('/api/auth/reset-password')
      .send({ ...account, code: '000000', password: 'Movie 123' })
      .expect(400)
      .expect((r) => assert.match(r.body.error, /λατινικά/));
    await change('wrong', next).expect(403);
    await change(account.password, 'short').expect(400);
    await change(account.password, account.password).expect(400);
    const result = await change(account.password, next).expect(200);
    await signed(api.get('/api/auth/profile')).expect(401);
    await api.post('/api/auth/login').send(account).expect(401);
    account.password = next;
    await api.post('/api/auth/login').send(account).expect(200);
    auth = 'Bearer ' + result.body.token;
    await signed(api.get('/api/auth/profile')).expect(200);
  });
  await t.test('favorites', async () => {
    for (let i = 0; i < 2; i++)
      await signed(api.post('/api/auth/favorites/22')).expect(200, {
        favoriteMovieIds: [22],
      });
    await signed(api.get('/api/auth/favorites')).expect(200, {
      favoriteMovieIds: [22],
    });
    await signed(api.delete('/api/auth/favorites/22')).expect(200, {
      favoriteMovieIds: [],
    });
  });
  const seed = () => api.post('/api/shows/seed/22').send({ releaseDate: '2099-01-01' }).expect(200);
  await t.test('duplicate generation and layouts', async () => {
    await Promise.all([seed(), seed()]);
    for (const [cinema, count] of [
      ['StarAvenue', 306],
      ['CinemaBlvd', 272],
    ]) {
      const { body } = await api.get('/api/shows').query({ cinema, movieId: 22 }).expect(200);
      assert.equal(body.shows.length, 21);
      assert.equal(body.shows[0].seats.length, count);
      showId = body.shows[0]._id;
    }
  });
  const reserve = (seatIndexes: number[], rewardCode?: string) =>
    api
      .post('/api/shows/' + showId + '/book')
      .send({ seatIndexes, rewardCode, movieTitle: 'Test', movieId: 22 });
  await t.test('simultaneous guests, all-or-none and preserved reservations', async () => {
    const responses = await Promise.all([reserve([1]), reserve([1])]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    assert.equal(responses.find((r) => r.status === 409)?.body.show.seats[1], false);
    await reserve([1, 2]).expect(409);
    await reserve([272]).expect(400);
    await seed();
    const show = await Show.findById(showId);
    assert.deepEqual(show?.seats.slice(1, 3), [false, true]);
  });
  await t.test('points, claims, rollback and cancellation', async () => {
    await signed(reserve([3, 4])).expect(201);
    const profile = async () => (await signed(api.get('/api/auth/profile')).expect(200)).body;
    assert.equal((await profile()).points, 20);
    const claim = () => signed(api.post('/api/auth/rewards/mt-1/claim'));
    const reward = (await claim().expect(200)).body.profile.claimedRewards[0];
    await claim().expect(400);
    await signed(reserve([5], reward.code)).expect(201);
    await signed(reserve([6], reward.code)).expect(400);
    assert.equal((await Show.findById(showId))?.seats[6], true);
    const list = (await signed(api.get('/api/bookings')).expect(200)).body.bookings;
    assert.equal(list.length, 2);
    assert.equal((await profile()).screeningsBooked, 1);
    assert.equal((await profile()).ticketsBooked, 3);
    const cancel = () =>
      signed(api.delete('/api/bookings/' + list.find((b: any) => b.rewardName)._id));
    await cancel().expect(200);
    assert.equal((await profile()).points, 20);
    assert.equal((await profile()).claimedRewards[0].usedAt, undefined);
    await reserve([5]).expect(201);
    await cancel().expect(422);
    assert.equal((await Show.findById(showId))?.seats[5], false);
  });
  await t.test('started screening cannot be cancelled or release seats', async () => {
    const booking = await Booking.findOne({ showId, seatIndexes: 3 }).orFail();
    const past = { date: '2000-01-01', time: '14:00' };
    await Show.updateOne({ _id: showId }, { $set: past });
    await Booking.updateOne({ _id: booking._id }, { $set: past });
    await signed(api.delete('/api/bookings/' + booking._id)).expect(422);
    assert.equal((await Booking.findById(booking._id))?.status, 'confirmed');
    assert.equal((await Show.findById(showId))?.seats[3], false);
  });
  await t.test('OAuth identity, verified email and account collisions', async (t) => {
    const body = { code: 'fake', verifier: 'x'.repeat(64) };
    let verified = true,
      email = 'social@example.org';
    t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
      if (url.endsWith('token')) {
        assert.equal((init.body as URLSearchParams).get('code_verifier'), body.verifier);
        return Response.json({ access_token: 'test' });
      }
      if (url.endsWith('/emails')) return Response.json([{ primary: true, verified, email }]);
      return Response.json({ sub: 'test', id: 123, email, email_verified: verified });
    });
    for (const provider of ['google', 'github']) {
      const prefix = provider.toUpperCase() + '_LOGIN_';
      process.env[prefix + 'CLIENT_ID'] = 'test';
      process.env[prefix + 'CLIENT_SECRET'] = 'test-secret';
      const url = '/api/auth/oauth/' + provider;
      const config = await api.get(url).expect(200);
      assert.deepEqual(Object.keys(config.body).sort(), ['id', 'redirect']);
      verified = false;
      await api.post(url).send(body).expect(401);
      verified = true;
      email = account.email;
      await api.post(url).send(body).expect(409);
      email = provider + '@example.org';
      await api.post(url).send(body).expect(200);
      const result = await api.post(url).send(body).expect(200);
      await api
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer ' + result.body.token)
        .expect(200);
      assert.equal(await User.countDocuments({ email }), 1);
    }
  });
});
