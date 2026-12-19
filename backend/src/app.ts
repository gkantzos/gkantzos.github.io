import express from "express";
import helmet from "helmet";
import cors from "cors";
import { api } from "./routes/index.js";
import { errors } from "./middleware/http.js";
export const app = express();
app.use(
  helmet(),
  cors({ origin: "http://localhost:3000" }),
  express.json({ limit: "16kb" }),
);
app.use("/api", api);
app.use((req, res) => {
  res.status(404).json({ error: "Δεν βρέθηκε διαδρομή." });
});
app.use(errors);
