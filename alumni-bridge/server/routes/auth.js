import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/index.js";
import { sign, validate, requireAuth } from "../middleware/auth.js";

const r = Router();
const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 7 * 864e5 };

r.post("/register", validate(z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(["student", "alumni"]) })),
  async (req, res) => {
    if (await User.findOne({ email: req.body.email })) return res.status(409).json({ error: "Email already registered" });
    const u = await User.create({ name: req.body.name, email: req.body.email, role: req.body.role, passwordHash: await bcrypt.hash(req.body.password, 12) });
    res.cookie("token", sign(u), cookie).status(201).json({ id: u._id, name: u.name, role: u.role, verificationStatus: u.verificationStatus });
  });

r.post("/login", validate(z.object({ email: z.string().email(), password: z.string() })), async (req, res) => {
  const u = await User.findOne({ email: req.body.email }).select("+passwordHash");
  if (!u || !(await bcrypt.compare(req.body.password, u.passwordHash))) return res.status(401).json({ error: "Wrong email or password" });
  res.cookie("token", sign(u), cookie).json({ id: u._id, name: u.name, role: u.role, verificationStatus: u.verificationStatus });
});
r.post("/logout", (_q, res) => res.clearCookie("token").json({ ok: true }));
r.get("/me", requireAuth, (req, res) => res.json(req.user));
export default r;
