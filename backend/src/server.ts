import 'dotenv/config';
import { app } from './app.js';
import { secret } from './middleware/http.js';
import { connect } from './config/database.js';
import { setupEmail } from './services/gmail.js';
try {
  secret();
  setupEmail();
  await connect(process.env.MONGODB_URI ?? '');
  const port = Number(process.env.PORT || 4000);
  const host = process.env.RENDER || process.env.HOST === '0.0.0.0' ? '0.0.0.0' : 'localhost';
  app.listen(port, host, () => console.log('MovieTime API listening on', port));
} catch (error) {
  console.error(
    'Startup failed. Check JWT_SECRET, MONGODB_URI and Atlas access.',
    (error as Error).name,
  );
  process.exit(1);
}
