import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { connectDB } from "./config/db.js";
import auth from "./routes/auth.js";
import assistance from "./routes/assistance.js";
import projects from "./routes/projects.js";
import contributions, { webhookRouter } from "./routes/contributions.js";
import misc from "./routes/misc.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
app.use("/api/v1/payments", webhookRouter);            // raw body, before json parser
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api/v1/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 50 }), auth);
app.use("/api/v1/assistance", assistance);
app.use("/api/v1/projects", projects);
app.use("/api/v1/contributions", contributions);
app.use("/api/v1", misc);
app.get("/health", (_q, res) => res.json({ ok: true }));
app.use((err, _q, res, _n) => { console.error(err); res.status(500).json({ error: "Something went wrong" }); });

connectDB().then(() => app.listen(process.env.PORT || 5000, () => console.log("API running")));
