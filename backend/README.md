# MovieTime API

Run commands in the backend folder using PowerShell. Node 26 and npm 11 were used locally.

1. Run `npm.cmd ci` on a fresh checkout. Run `npm.cmd run setup` to create .env with a random JWT secret. Existing .env files are preserved.
2. Enter your Atlas URI in MONGODB_URI. Use the Atlas application connection string with URL-encoded credentials, allow the current IP in Atlas and grant access only to movietime. The application explicitly selects that database. Never commit or share .env.
3. Set SMTP_HOST, SMTP_PORT (587 for STARTTLS or 465 for implicit TLS), SMTP_USER, SMTP_PASS and SMTP_FROM (authorized sender). Quote values containing #. Without these settings registration and recovery return 503. Verification and recovery codes expire in ten minutes with five attempts. A repeated registration for a pending account issues a new code. JWTs expire after one day.
4. Run `npm.cmd run inspect` before using existing data. It reports sampled field names and types and index keys without document values. Review users, bookings and shows for compatibility. No automatic index creation, resets, migrations or startup seeding. Back up the database before enabling writes. Prefer a staging copy first.
5. Run `npm.cmd run dev` for http://localhost:4000. Start React separately from the parent directory using `npm.cmd start`. CORS permits http://localhost:3000. Alternatively run `npm.cmd run build` then `npm.cmd start` in backend.
6. Run `npm.cmd test` for a disposable local replica set with a fake mailer. The first run downloads MongoDB. Tests ignore Atlas and SMTP credentials.

## Compatibility

Existing users need normalized email, bcrypt passwordHash or password, and isVerified or verified. Bookings use ObjectId userId and showId, movieId, movieTitle, cinemaId, hall, date, time, seatIndexes and confirmed/cancelled status. Legacy bookings without pointsEarned do not adjust balances on cancellation. Only compatible documents should be used. No old signing key is needed. Sign out and back in if localStorage contains an old token.

Screenings use YYYY-MM-DD and HH:mm in Los Angeles or New York. StarAvenue has 9 halls of 306 seats, CinemaBlvd 8 of 272. Each row has 17 seats. True means available. The details page triggers seven days of scheduling from today or release, whichever is later. Slots are 14:00, 18:00 and 22:00. Existing halls and sold seats are preserved. A full slot is skipped. Public generation trusts frontend movie metadata and is intended for local use. Restrict generation and validate titles and release dates against a trusted catalogue before public deployment.

## Endpoints under /api

- POST auth/register, auth/verify, auth/login, auth/forgot-password and auth/reset-password.
- Authenticated GET auth/profile and auth/favorites, POST or DELETE auth/favorites/:id, POST auth/rewards/:id/claim.
- POST shows/seed/:movieId with releaseDate. GET shows?cinema=StarAvenue&movieId=22.
- POST shows/:id/book with seatIndexes, movieId, movieTitle and optional rewardCode. Omit Authorization for guests. Seat conflicts return 409 with error and show.
- Authenticated GET bookings and DELETE bookings/:id. Only the owner can cancel before local showtime. Guests have no management UI.

## MovieTime Club

Each authenticated seat earns 10 points. Claim each tier once without spending points. One account-bound code per booking, single use, no expiry. Cancellation reverses earned points and restores a used code. Eligibility follows the current balance. The frontend displays reward names and codes. There is no checkout, price calculation or physical fulfillment integration.

| Points | Achievement | Reward |
|---:|---|---|
| 10 | First Frame | Small popcorn |
| 20 | Double Feature | Soft drink |
| 30 | Snack Break | Nachos |
| 50 | Opening Weekend | Popcorn and drink |
| 70 | Scene Stealer | Ice cream and drink |
| 100 | Ticket Collector | Free ticket |
| 120 | Plot Twist | Large popcorn |
| 150 | After Credits | Hot dog and drink |
| 200 | Box Office Star | Free ticket and popcorn |
| 250 | Cinema Regular | Snack combo for two |
| 300 | Silver Screen | Two free tickets |
| 400 | Directors Cut | Two tickets and two drinks |
| 500 | Golden Reel | Movie night for two with snacks |
| 600 | Premiere Guest | Three free tickets |
| 750 | Festival Favourite | Movie night for three with snacks |
| 900 | Screen Legend | Four free tickets |
| 1000 | Century Club | Movie night for four with snacks |
| 1250 | Hall of Fame | Five free tickets |
| 1500 | Lifetime Spotlight | Movie night for five with snacks |
| 2000 | MovieTime Royalty | Movie night for six with snacks |

## Render email

Enable Gmail API in Google Cloud. Configure Google Auth Platform for an external audience, add the sender as a test user during testing and request only https://www.googleapis.com/auth/gmail.send. Create a Web application OAuth client with https://developers.google.com/oauthplayground as an authorized redirect URI.

In OAuth Playground choose your own OAuth credentials, offline access and consent. Enter the client ID and secret, authorize gmail.send with the sending account and exchange the authorization code. In Render Environment set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN (the refresh token, not the access token) and GMAIL_FROM (the authorized Gmail address). Save and redeploy. Never commit credentials. External testing tokens can expire after seven days. For ongoing use review Google's publishing requirements and reauthorize after switching to production.

The API requests a fresh access token for each email. Local development defaults to SMTP when all Gmail variables are empty. Render does not use SMTP. The startup log confirms configuration only. Verify delivery through registration and recovery with your own inbox.

## Google and GitHub login
Create separate Google Web and GitHub OAuth clients for each environment. Use https://gkantzos.github.io/oauth.html on Render or http://localhost:3000/oauth.html locally (development mode). Configure GOOGLE_LOGIN_CLIENT_ID, GOOGLE_LOGIN_CLIENT_SECRET, GITHUB_LOGIN_CLIENT_ID and GITHUB_LOGIN_CLIENT_SECRET on the server only. Keep Gmail delivery credentials separate. Sign in uses verified email and provider ID. Existing accounts must use their original login method.
