import nodemailer from "nodemailer";
import { configureEmail } from "./email.js";
export function setupSMTP() {
  const {
    SMTP_HOST: host,
    SMTP_PORT,
    SMTP_USER: user,
    SMTP_PASS: pass,
    SMTP_FROM: from,
  } = process.env;
  if (!host || !user || !pass || !from) {
    console.warn("SMTP not configured. Registration and recovery unavailable.");
    return;
  }
  const port = Number(SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user, pass },
  });
  configureEmail(async (to, code, kind) => {
    const subject =
      kind === "verification" ? "Επαλήθευση email" : "Επαναφορά κωδικού";
    await transport.sendMail({
      from,
      to,
      subject: "MovieTime | " + subject,
      text:
        "MovieTime — " +
        subject +
        "\n\nΚωδικός: " +
        code +
        "\nΙσχύει για 10 λεπτά. Μην τον κοινοποιήσετε σε κανέναν.",
    });
  });
}
