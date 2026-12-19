import fs from "node:fs";
import { randomBytes } from "node:crypto";
if (!fs.existsSync(".env")) {
  fs.writeFileSync(
    ".env",
    fs
      .readFileSync(".env.example", "utf8")
      .replace("JWT_SECRET=", "JWT_SECRET=" + randomBytes(48).toString("hex")),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Created local .env. Set MONGODB_URI and SMTP values.");
} else console.log("Kept existing .env.");
