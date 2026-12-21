import { options, exchange } from '../controllers/oauth.js';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../middleware/http.js';
import { issue, login, complete } from '../controllers/auth.js';
import {
  changePassword,
  updateProfile,
  getProfile,
  favorites,
  claimReward,
} from '../controllers/account.js';
import { generate, shows } from '../controllers/shows.js';
import { book, history, cancel } from '../controllers/bookings.js';
const limit = (limit: number) =>
  rateLimit({
    limit,
    windowMs: 60000,
    message: { error: 'Δοκιμάστε ξανά σε λίγο.' },
  });
const auth = authenticate(),
  send = limit(5),
  check = limit(20);
export const api = Router();
api.post('/auth/register', send, issue('verification'));
api.post('/auth/verify', check, complete('verification'));
api.post('/auth/forgot-password', send, issue('recovery'));
api.post('/auth/reset-password', check, complete('recovery'));
api.get('/auth/oauth/:provider', check, options);
api.post('/auth/oauth/:provider', check, exchange);
api.post('/auth/login', check, login);
const edits = limit(20);
api.patch('/auth/profile', auth, edits, updateProfile);
api.patch('/auth/password', auth, edits, changePassword);
api.get('/auth/profile', auth, getProfile);
api.get('/auth/favorites', auth, favorites);
api.post('/auth/favorites/:id', auth, favorites);
api.delete('/auth/favorites/:id', auth, favorites);
api.post('/auth/rewards/:id/claim', auth, claimReward);
api.post('/shows/seed/:movieId', limit(15), generate);
api.get('/shows', shows);
api.post('/shows/:id/book', limit(30), authenticate(true), book);
api.get('/bookings', auth, history);
api.delete('/bookings/:id', auth, cancel);
