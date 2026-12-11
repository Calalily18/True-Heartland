/**
 * Validates a submission and scores it. Pure: no network, no environment, safe to unit-test.
 * The browser sends raw answers and contact details; everything here is recomputed on the server.
 */
import {
  isShown, scoreAssessment, validateContact, valueRange,
  type Answer, type Answers, type Question, type ValueResult,
} from "../scoring.ts";

export interface Content {
  tiers: [string, string][];
  zones: Record<string, string>;
  nextSteps: string[];
  industries: { name: string; adj: number; note: string }[];
}

export interface Contact { name: string; company: string; phone: string; email: string }

export type ParseResult =
  | { ok: true; answers: Answers; contact: Contact }
  | { ok: false; status: 400; error: string; fields?: Record<string, string> };

const MAX_DOLLARS = 1e12;

/** Checks one answer against its question. Returns the clean value, or an error message. */
function cleanAnswer(q: Question, v: unknown): { value: Answer } | { error: string } {
  if (v === "na") return q.allowNA ? { value: "na" } : { error: `${q.ref}: Not applicable is not allowed` };
  if (q.kind === "choice") {
    if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < q.options.length) return { value: v as number };
    return { error: `${q.ref}: not a valid option` };
  }
  if (q.kind === "multi") {
    if (!Array.isArray(v) || v.length === 0) return { error: `${q.ref}: choose at least one` };
    const ok = v.every((x) => Number.isInteger(x) && x >= 0 && x < q.options.length);
    if (!ok) return { error: `${q.ref}: not a valid option` };
    return { value: [...new Set(v as number[])].sort((a, b) => a - b) };
  }
  if (q.kind === "number") {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_DOLLARS) return { value: Math.round(v) };
    return { error: `${q.ref}: enter a number of zero or more` };
  }
  return { error: `${q.ref}: unexpected answer` };
}

/** Validates the request body: known questions only, valid values, hidden questions dropped, nothing required missing. */
export function parseSubmission(qs: Question[], body: unknown): ParseResult {
  if (!body || typeof body !== "object") return { ok: false, status: 400, error: "Invalid request." };
  const b = body as Record<string, unknown>;
  if (b.consent !== true) return { ok: false, status: 400, error: "Consent is required." };

  const raw = b.answers;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, status: 400, error: "Answers are missing." };
  const byRef = new Map(qs.filter((q) => q.kind !== "contact").map((q) => [q.ref, q]));
  const answers: Answers = {};
  const fields: Record<string, string> = {};
  for (const [ref, v] of Object.entries(raw as Record<string, unknown>)) {
    const q = byRef.get(ref);
    if (!q) return { ok: false, status: 400, error: `Unknown question: ${ref.slice(0, 40)}` };
    if (v === null || v === undefined) continue;
    const r = cleanAnswer(q, v);
    if ("error" in r) fields[ref] = r.error;
    else answers[ref] = r.value;
  }
  if (Object.keys(fields).length) return { ok: false, status: 400, error: "Some answers are not valid.", fields };

  // Drop answers to questions this person was not shown (in question order, so show-if chains resolve).
  for (const q of qs) if (answers[q.ref] !== undefined && !isShown(q, answers)) delete answers[q.ref];

  const c = (b.contact ?? {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 200) : "");
  const contact = { name: str(c.name), company: str(c.company), phone: str(c.phone), email: str(c.email) };
  const check = validateContact(contact);
  if (!check.ok) return { ok: false, status: 400, error: "Check your contact details.", fields: check.errors };
  let digits = contact.phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);

  // Scored questions (from the engine), plus the unscored single-choice context questions, are required.
  // Dollar questions are optional, as their wording says.
  const missing = [
    ...scoreAssessment(qs, answers).missing,
    ...qs.filter((q) => !q.scored && q.kind === "choice" && isShown(q, answers) && answers[q.ref] === undefined)
      .map((q) => q.ref),
  ];
  if (missing.length) {
    return { ok: false, status: 400, error: "Some questions still need an answer.",
      fields: Object.fromEntries(missing.map((ref) => [ref, "required"])) };
  }
  return { ok: true, answers, contact: { ...contact, phone: digits, email: contact.email.toLowerCase() } };
}

const num = (a: Answer) => (typeof a === "number" ? a : undefined);
const choice = (qs: Question[], ref: string, a: Answers) => {
  const v = a[ref];
  const q = qs.find((x) => x.ref === ref);
  return typeof v === "number" && q ? q.options[v]?.text : undefined;
};

export interface Evaluation {
  score: number; raw: number; tier: number; tierName: string; tierDescription: string;
  categories: ReturnType<typeof scoreAssessment>["categories"];
  priorities: ReturnType<typeof scoreAssessment>["priorities"];
  map: ReturnType<typeof scoreAssessment>["map"] & { text: string };
  ownerDependence: number | null;
  value: ValueResult;
  industry: string | null; industryNote: string | null;
  revenueRange: string | null; goal: string | null; nextSteps: string | null;
}

/** The full result. `value` holds dollar figures: it never goes to the prospect email, ClickUp, or logs. */
export function evaluate(qs: Question[], content: Content, a: Answers): Evaluation {
  const s = scoreAssessment(qs, a);
  const [tierName, tierDescription] = content.tiers[s.tier - 1];
  const ind = typeof a.industry === "number" ? content.industries[a.industry] : undefined;
  const value = valueRange({
    ebitda: num(a.ebitda), revenueActual: num(a.revenue_actual), revenueRangeIdx: num(a.revenue_range),
    industry: ind ?? { name: "Other", adj: 0 }, earningsType: num(a.earnings_type),
    realEstateIdx: num(a.real_estate), realEstateValue: num(a.real_estate_value), rentGap: num(a.rent_gap),
    hardAssets: num(a.hard_assets), debt: num(a.business_debt), ownerDependencePct: s.ownerDependence,
  });
  const goalIdx = num(a.exit_intent);
  return {
    score: s.score, raw: s.raw, tier: s.tier, tierName, tierDescription,
    categories: s.categories, priorities: s.priorities,
    map: { ...s.map, text: content.zones[s.map.zone] ?? "" },
    ownerDependence: s.ownerDependence, value,
    industry: ind?.name ?? null, industryNote: ind?.note ?? null,
    revenueRange: choice(qs, "revenue_range", a) ?? null,
    goal: choice(qs, "exit_intent", a) ?? null,
    nextSteps: goalIdx != null ? content.nextSteps[goalIdx] ?? null : null,
  };
}
