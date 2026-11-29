import express, { Router } from "express";
import crypto from "crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import { Contribution, WebhookEvent, Assistance, Project } from "../models/index.js";
import { requireAuth, requireRole, requireVerified, validate } from "../middleware/auth.js";

export const webhookRouter = Router();   // mounted BEFORE express.json() so the raw body is available
const rz = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

webhookRouter.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["x-razorpay-signature"];
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(req.body).digest("hex");
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.status(400).end();
  const ev = JSON.parse(req.body); const eventId = req.headers["x-razorpay-event-id"] || ev.id;
  try { await WebhookEvent.create({ providerEventId: eventId, eventType: ev.event, signatureVerified: true, processedAt: new Date() }); }
  catch (e) { if (e.code === 11000) return res.json({ duplicate: true }); throw e; }   // idempotent: duplicates ignored
  if (ev.event === "payment.captured") {
    const p = ev.payload.payment.entity;
    const c = await Contribution.findOneAndUpdate({ providerOrderId: p.order_id }, { paymentStatus: "SUCCEEDED", providerPaymentId: p.id }, { new: true });
    if (c?.targetType === "project") await Project.findByIdAndUpdate(c.targetId, { $inc: { fundedMinor: c.amountMinor } });
    if (c?.targetType === "assistance") await Assistance.findByIdAndUpdate(c.targetId, { status: "PARTIALLY_FUNDED" });
  }
  if (ev.event === "payment.failed") await Contribution.findOneAndUpdate({ providerOrderId: ev.payload.payment.entity.order_id }, { paymentStatus: "FAILED" });
  res.json({ ok: true });
});

const r = Router(); r.use(requireAuth);
r.post("/order", requireRole("alumni"), requireVerified, validate(z.object({ targetType: z.enum(["assistance", "project"]), targetId: z.string().length(24), amountMinor: z.number().int().min(10000) })),
  async (req, res) => {
    const { targetType, targetId, amountMinor } = req.body;
    const target = targetType === "project" ? await Project.findOne({ _id: targetId, approvalStatus: "PUBLISHED" }) : await Assistance.findOne({ _id: targetId, status: { $in: ["PUBLISHED", "PARTIALLY_FUNDED"] } });
    if (!target) return res.status(404).json({ error: "Target not open for contributions" });
    const order = await rz().orders.create({ amount: amountMinor, currency: "INR", receipt: `c_${Date.now()}` });
    await Contribution.create({ contributorId: req.user._id, targetType, targetId, amountMinor, providerOrderId: order.id });
    res.json({ orderId: order.id, amount: order.amount, key: process.env.RAZORPAY_KEY_ID });
  });
r.get("/mine", async (req, res) => res.json(await Contribution.find({ contributorId: req.user._id }).sort("-createdAt")));
export default r;
