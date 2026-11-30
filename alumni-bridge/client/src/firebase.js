import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported, logEvent } from "firebase/analytics";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

const firebaseConfig = {
  apiKey: "AIzaSyDwpmZr3MMk2qqPDDC2A6N3NcFT1ctRQtM",
  authDomain: "almini.firebaseapp.com",
  projectId: "almini",
  storageBucket: "almini.firebasestorage.app",
  messagingSenderId: "455354845298",
  appId: "1:455354845298:web:bcb9cbc31967360fbd1aeb",
  measurementId: "G-MFSN39Z6TZ",
};

export const firebaseApp = initializeApp(firebaseConfig);
export const analyticsPromise = isSupported()
  .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
  .catch(() => null);

export const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
export const model = getGenerativeModel(ai, { model: "gemini-4-hydrogen" });

export async function trackEvent(name, params = {}) {
  try {
    const analytics = await analyticsPromise;
    if (analytics) logEvent(analytics, name, params);
  } catch {
    // Ignore analytics errors when blocked by client privacy extensions
  }
}

export async function askBridgeAssistant({ question, user, overview = {}, history = [] }) {
  const recent = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
    .join("\n");

  const prompt = [
    "You are the Alumni Bridge Assistant for Central University's campus engagement portal.",
    "Be concise, practical, and accurate about the app's real features:",
    "- Student support (/assistance): verified students submit confidential fee-assistance requests; faculty/admin review & publish; verified alumni contribute.",
    "- Project funding (/projects): students propose milestone-based projects; faculty/admin approve; alumni sponsor.",
    "- Internships (/internships): alumni/faculty post roles; verified students apply.",
    "- Mentorship (/mentorship) & Alumni directory (/directory): verified alumni appear in the directory; students request mentorship.",
    "- Events (/events) & External evaluation (/evaluators): campus events with RSVP and evaluation panels.",
    "- Administration (/administration): faculty/admin verify newly registered real-time users and approve submissions.",
    `Current signed-in user: ${user?.name} (role: ${user?.role}, verification: ${user?.verificationStatus}).`,
    `Live workspace stats: ${overview.verifiedAlumni ?? 0} verified alumni, ${overview.publishedProjects ?? 0} published projects, ${overview.publishedInternships ?? 0} published internships, ${overview.pendingUsers ?? 0} pending user verifications.`,
    recent ? `Conversation so far:\n${recent}` : "",
    `User question: ${question}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function recommendMatches({ mode, user, items, goal }) {
  const summaryItems = items.slice(0, 20).map((item) =>
    mode === "mentors"
      ? {
          id: item._id,
          name: item.name,
          department: item.profile?.department || "",
          batch: item.profile?.batch || "",
          employer: item.profile?.employer || "",
          jobTitle: item.profile?.jobTitle || "",
          skills: [...(item.profile?.skills || []), ...(item.profile?.expertise || [])],
        }
      : {
          id: item._id,
          title: item.title,
          company: item.company || "",
          location: item.location || "",
          mode: item.mode || "",
          skills: item.skills || [],
          description: (item.description || "").slice(0, 180),
        }
  );

  const prompt = [
    `You are matching a user on Alumni Bridge with the best ${mode === "mentors" ? "alumni mentors" : "internships"}.`,
    `User profile: name=${user?.name}, role=${user?.role}, department=${user?.profile?.department || "unspecified"}, skills=${(user?.profile?.skills || []).join(", ") || "unspecified"}.`,
    `User goal / focus: ${goal || "Best overall fit"}`,
    `Available ${mode}: ${JSON.stringify(summaryItems)}`,
    'Respond ONLY with valid JSON (no markdown fences) in this shape: {"summary":"1-2 sentence overview","matches":[{"id":"exact_id","title":"display name or role","fit":"short reason","tip":"1 actionable tip"}]} (at most 3 matches).',
  ].join("\n\n");

  const result = await model.generateContent(prompt);
  const raw = result.response.text().trim();
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return { summary: raw, matches: [] };
  }
}
