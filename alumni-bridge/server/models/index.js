import mongoose from "mongoose";
const { Schema, model } = mongoose;
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });
const opts = { timestamps: true };

export const User = model("User", new Schema({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["student", "alumni", "faculty", "admin"], default: "student" },
  accountStatus: { type: String, enum: ["active", "suspended"], default: "active" },
  verificationStatus: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
  profile: { department: String, year: Number, skills: [String], interests: [String], employer: String, jobTitle: String, expertise: [String] },
}, opts));

export const Assistance = model("Assistance", new Schema({
  studentId: { ...ref("User"), index: true }, reason: String, requestedAmountMinor: Number, currency: { type: String, default: "INR" },
  documentRefs: [String], status: { type: String, default: "SUBMITTED", index: true },
  allocationStatus: { type: String, default: "NOT_STARTED" }, reviewerId: ref("User"), reviewNote: String,
  history: [{ status: String, by: ref("User"), note: String, at: { type: Date, default: Date.now } }],
}, opts));

export const Project = model("Project", new Schema({
  teamLeadId: ref("User"), title: String, abstract: String, budgetMinor: Number, fundedMinor: { type: Number, default: 0 },
  milestones: [{ title: String, done: { type: Boolean, default: false }, evidence: String }],
  approvalStatus: { type: String, default: "SUBMITTED", index: true },
}, opts));

export const Contribution = model("Contribution", new Schema({
  contributorId: ref("User"), targetType: { type: String, enum: ["assistance", "project"] }, targetId: Schema.Types.ObjectId,
  amountMinor: Number, currency: { type: String, default: "INR" },
  paymentStatus: { type: String, default: "CREATED" }, reconStatus: { type: String, default: "RECONCILIATION_REQUIRED" },
  providerOrderId: { type: String, unique: true, sparse: true }, providerPaymentId: String,
}, opts));

export const WebhookEvent = model("WebhookEvent", new Schema({
  providerEventId: { type: String, unique: true }, eventType: String, signatureVerified: Boolean, processedAt: Date,
}, opts));

export const Internship = model("Internship", new Schema({
  publisherId: ref("User"), title: String, description: String, skills: [String], location: String, deadline: Date,
  status: { type: String, default: "PENDING", index: true },
  applications: [{ studentId: ref("User"), resumeRef: String, status: { type: String, default: "APPLIED" } }],
}, opts));

export const Notification = model("Notification", new Schema({ recipientId: { ...ref("User"), index: true }, type: String, message: String, readAt: Date }, opts));
export const AuditLog = model("AuditLog", new Schema({ actorId: ref("User"), action: String, entityType: String, entityId: Schema.Types.ObjectId, metadata: Object }, opts));
