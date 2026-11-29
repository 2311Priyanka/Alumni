import { Router } from "express";
import { z } from "zod";
import { Project } from "../models/index.js";
import { requireAuth, requireRole, requireVerified, validate, audit } from "../middleware/auth.js";

const r = Router(); r.use(requireAuth);
r.post("/", requireRole("student"), requireVerified, validate(z.object({ title: z.string().min(4), abstract: z.string().min(20), budgetMinor: z.number().int().positive(), milestones: z.array(z.object({ title: z.string() })).min(1) })),
  async (req, res) => res.status(201).json(await Project.create({ ...req.body, teamLeadId: req.user._id })));
r.get("/", async (req, res) => res.json(await Project.find({ approvalStatus: "PUBLISHED" }).sort("-createdAt")));
r.patch("/:id/approval", requireRole("faculty", "admin"), validate(z.object({ approvalStatus: z.enum(["APPROVED", "REJECTED", "PUBLISHED"]) })), async (req, res) => {
  const p = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await audit(req.user._id, "project.approval", "Project", p._id, req.body); res.json(p);
});
r.patch("/:id/milestones/:idx", requireRole("faculty"), async (req, res) => {
  const p = await Project.findById(req.params.id); p.milestones[req.params.idx].done = true; p.milestones[req.params.idx].evidence = req.body.evidence;
  await p.save(); res.json(p);
});
export default r;
