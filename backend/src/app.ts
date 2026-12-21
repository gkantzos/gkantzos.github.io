import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { api } from './routes/index.js';
import { errors } from './middleware/http.js';
export const app = express();
if (process.env.RENDER) app.set('trust proxy', 1);
app.use(
  helmet(),
  cors({ origin: ['http://localhost:3000', 'https://gkantzos.github.io'] }),
  express.json({ limit: '16kb' }),
);
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});
app.use('/api', api);
app.use((_req, res) => {
  res.status(404).json({ error: 'Δεν βρέθηκε διαδρομή.' });
});
app.use(errors);
