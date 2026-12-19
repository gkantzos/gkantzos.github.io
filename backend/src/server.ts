import "dotenv/config";
import { app } from "./app.js";
import { secret } from "./middleware/http.js";
import { connect } from "./config/database.js";
import { setupSMTP } from "./services/smtp.js";
try {
  secret();
  setupSMTP();
  await connect(process.env.MONGODB_URI ?? "");
  app.listen(4000, "localhost", () =>
    console.log("MovieTime API http://localhost:4000"),
  );
} catch (error) {
  console.error(
    "Startup failed. Check JWT_SECRET, MONGODB_URI and Atlas access.",
    (error as Error).name,
  );
  process.exit(1);
}
