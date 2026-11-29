import { Router } from "express";
import { z } from "zod";
import { User, Internship, Notification, AuditLog, Assistance, Project, Contribution } from "../models/index.js";
import { requireAuth, requireRole, requireVerified, validate, audit } from "../middleware/auth.js";

const r = Router(); r.use(requireAuth);
// Internships
r.post("/internships", requireRole("alumni"), requireVerified, validate(z.object({ title: z.string().min(3), description: z.string(), skills: z.array(z.string()), location: z.string(), deadline: z.coerce.date() })),
  async (req, res) => res.status(201).json(await Internship.create({ ...req.body, publisherId: req.user._id })));
r.get("/internships", async (_q, res) => res.json(await Internship.find({ status: "PUBLISHED" }).select("-applications").sort("-createdAt")));
r.patch("/internships/:id/publish", requireRole("faculty", "admin"), async (req, res) => res.json(await Internship.findByIdAndUpdate(req.params.id, { status: "PUBLISHED" }, { new: true })));
r.post("/internships/:id/applications", requireRole("student"), requireVerified, async (req, res) => {
  const i = await Internship.findById(req.params.id);
  if (i.applications.some((a) => String(a.studentId) === String(req.user._id))) return res.status(409).json({ error: "Already applied" });
  i.applications.push({ studentId: req.user._id, resumeRef: req.body.resumeRef }); await i.save();
  await Notification.create({ recipientId: i.publisherId, type: "internship", message: `New application for ${i.title}` }); res.status(201).json({ ok: true });
});
// Notifications
r.get("/notifications", async (req, res) => res.json(await Notification.find({ recipientId: req.user._id }).sort("-createdAt").limit(50)));
r.patch("/notifications/:id/read", async (req, res) => res.json(await Notification.findOneAndUpdate({ _id: req.params.id, recipientId: req.user._id }, { readAt: new Date() }, { new: true })));
// Admin
r.get("/admin/verification-queue", requireRole("faculty", "admin"), async (_q, res) => res.json(await User.find({ verificationStatus: "pending" })));
r.post("/admin/verification/:id/:decision", requireRole("faculty", "admin"), async (req, res) => {
  const status = req.params.decision === "approve" ? "verified" : "rejected";
  const u = await User.findByIdAndUpdate(req.params.id, { verificationStatus: status }, { new: true });
  await audit(req.user._id, `verification.${status}`, "User", u._id); res.json(u);
});
r.get("/admin/analytics", requireRole("admin"), async (_q, res) => {
  const [users, requests, projects, raised] = await Promise.all([User.countDocuments({ verificationStatus: "verified" }), Assistance.countDocuments(), Project.countDocuments({ approvalStatus: "PUBLISHED" }),
    Contribution.aggregate([{ $match: { paymentStatus: "SUCCEEDED" } }, { $group: { _id: null, total: { $sum: "$amountMinor" } } }])]);
  res.json({ verifiedUsers: users, requests, publishedProjects: projects, raisedMinor: raised[0]?.total || 0 });
});
r.get("/admin/audit-logs", requireRole("admin"), async (_q, res) => res.json(await AuditLog.find().sort("-createdAt").limit(100)));
export default r;
