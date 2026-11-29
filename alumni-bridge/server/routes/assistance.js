import { Router } from "express";
import { z } from "zod";
import { Assistance, Notification } from "../models/index.js";
import { requireAuth, requireRole, requireVerified, validate, audit } from "../middleware/auth.js";

const r = Router(); r.use(requireAuth);
const REVIEW = ["UNDER_REVIEW", "NEEDS_INFORMATION", "VERIFIED", "REJECTED", "APPROVED", "PUBLISHED"];

r.post("/", requireRole("student"), requireVerified, validate(z.object({ reason: z.string().min(20), requestedAmountMinor: z.number().int().positive(), documentRefs: z.array(z.string()).default([]) })),
  async (req, res) => {
    const a = await Assistance.create({ ...req.body, studentId: req.user._id, history: [{ status: "SUBMITTED", by: req.user._id }] });
    await audit(req.user._id, "assistance.submit", "Assistance", a._id); res.status(201).json(a);
  });

r.get("/mine", requireRole("student"), async (req, res) => res.json(await Assistance.find({ studentId: req.user._id }).sort("-createdAt")));
r.get("/published", requireRole("alumni", "admin"), async (_q, res) =>   // public view hides documents/personal details
  res.json(await Assistance.find({ status: { $in: ["PUBLISHED", "PARTIALLY_FUNDED"] } }).select("reason requestedAmountMinor currency status")));
r.get("/queue", requireRole("faculty", "admin"), async (req, res) =>
  res.json(await Assistance.find({ status: { $in: ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFORMATION"] } }).populate("studentId", "name profile").sort("createdAt")));

r.get("/:id", async (req, res) => {          // record-level ownership check
  const a = await Assistance.findById(req.params.id); if (!a) return res.status(404).json({ error: "Not found" });
  const allowed = String(a.studentId) === String(req.user._id) || ["faculty", "admin"].includes(req.user.role);
  allowed ? res.json(a) : res.status(403).json({ error: "Not allowed" });
});

r.patch("/:id/review", requireRole("faculty", "admin"), validate(z.object({ status: z.enum(REVIEW), note: z.string().optional() })), async (req, res) => {
  const a = await Assistance.findById(req.params.id); if (!a) return res.status(404).json({ error: "Not found" });
  a.status = req.body.status; a.reviewerId = req.user._id; a.reviewNote = req.body.note;
  a.history.push({ status: a.status, by: req.user._id, note: req.body.note });
  await a.save();
  await Notification.create({ recipientId: a.studentId, type: "assistance", message: `Your request is now ${a.status.replace("_", " ").toLowerCase()}` });
  await audit(req.user._id, "assistance.review", "Assistance", a._id, { status: a.status }); res.json(a);
});

// Allocation is confirmed by authorised staff only, separate from payment.
r.patch("/:id/allocation", requireRole("admin"), validate(z.object({ allocationStatus: z.enum(["PARTIAL", "CONFIRMED", "CLOSED"]) })), async (req, res) => {
  const a = await Assistance.findByIdAndUpdate(req.params.id, { allocationStatus: req.body.allocationStatus }, { new: true });
  await audit(req.user._id, "assistance.allocation", "Assistance", a._id, req.body); res.json(a);
});
export default r;
