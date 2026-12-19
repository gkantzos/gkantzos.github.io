import { Failure } from "../middleware/http.js";
export type Mailer = (
  email: string,
  code: string,
  purpose: "verification" | "recovery",
) => Promise<void>;
let transport: Mailer | undefined;
export function configureEmail(send: Mailer) {
  transport = send;
}
export function mailer() {
  if (!transport)
    throw new Failure(503, "Η υπηρεσία email δεν έχει ρυθμιστεί.");
  return transport;
}
