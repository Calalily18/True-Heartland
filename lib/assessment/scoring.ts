/**
 * Heartland Readiness Assessment: scoring engine.
 * Source of truth: Heartland_Readiness_Assessment_Questions_and_Scoring.docx
 * (Sections 1 to 4). Pure functions, no dependencies, safe to run on the server.
 * Server-side only: never trust a score sent from the browser.
 *
 * Answers: { [ref]: number }          choice index (0 = weakest)
 *          { [ref]: "na" }             Not applicable (only where allowNA)
 *          { [ref]: number[] }         multi-select (unscored)
 *          { [ref]: number }           numbers for the dollar questions
 */

export type Axis = "growth" | "capacity" | "both" | "none";
export interface Option { text: string; points?: number; priorityLine?: string | null }
export interface Question {
  n: number; ref: string; text: string; kind: "choice" | "multi" | "number" | "contact";
  scored: boolean; category: string | null; axis: Axis; allowNA: boolean;
  showIf: { ref: string; anyOf?: number[]; answered?: boolean } | null;
  options: Option[];
}
export type Answer = number | "na" | number[] | undefined;
export type Answers = Record<string, Answer>;

const WEIGHTS: Record<string, number> = {
  "Leadership & Dependency": 17.5, "Financial Health": 17.5,
  "Sales & Customer Concentration": 8, "Marketing": 7,
  "Operations & Systems": 15, "People & Culture": 15,
  "Legal & Risk": 5, "Growth & Exit Planning": 15,
};

export function isShown(q: Question, a: Answers): boolean {
  if (!q.showIf) return true;
  const v = a[q.showIf.ref];
  if (q.showIf.answered) return typeof v === "number" && v > 0;
  return typeof v === "number" && (q.showIf.anyOf ?? []).includes(v);
}

/** Position of the chosen option as 0..1 (first = 0, last = 1). */
function position(q: Question, idx: number): number {
  const k = q.options.length;
  return k > 1 ? idx / (k - 1) : 0;
}

export interface Seen { q: Question; idx: number; pos: number; points: number }

/** Scored answers the respondent actually gave (shown, answered, not N/A). */
export function seenAnswers(qs: Question[], a: Answers): Seen[] {
  const out: Seen[] = [];
  for (const q of qs) {
    if (!q.scored || !isShown(q, a)) continue;
    const v = a[q.ref];
    if (v === "na" && q.allowNA) continue;
    if (typeof v !== "number" || v < 0 || v >= q.options.length) continue;
    out.push({ q, idx: v, pos: position(q, v), points: 4 * position(q, v) });
  }
  return out;
}

export function missingRequired(qs: Question[], a: Answers): string[] {
  return qs
    .filter((q) => q.scored && isShown(q, a))
    .filter((q) => {
      const v = a[q.ref];
      return !(v === "na" ? q.allowNA : typeof v === "number" && v >= 0 && v < q.options.length);
    })
    .map((q) => q.ref);
}

export type Tag = "Needs work" | "Developing" | "Strong";
export interface CategoryResult {
  name: string; weight: number; earned: number; max: number; pct: number; tag: Tag;
}

export function tagFor(pct: number): Tag {
  const e = 1e-9;
  if (pct <= 1 / 3 + e) return "Needs work";
  if (pct <= 2 / 3 + e) return "Developing";
  return "Strong";
}

export function categoryResults(qs: Question[], a: Answers): CategoryResult[] {
  const seen = seenAnswers(qs, a);
  return Object.keys(WEIGHTS).flatMap((name) => {
    const mine = seen.filter((s) => s.q.category === name);
    if (mine.length === 0) return []; // every question N/A: category dropped, weights re-blend
    const earned = mine.reduce((t, s) => t + s.points, 0);
    const max = 4 * mine.length;
    const pct = earned / max;
    return [{ name, weight: WEIGHTS[name], earned, max, pct, tag: tagFor(pct) }];
  });
}

export function overall(cats: CategoryResult[]): { raw: number; score: number; tier: number } {
  const wsum = cats.reduce((t, c) => t + c.weight, 0);
  const raw = wsum ? (cats.reduce((t, c) => t + c.pct * c.weight, 0) / wsum) * 100 : 0;
  // Tier uses the unrounded score: one tier per ten points, 100 is tier 10.
  const tier = Math.min(10, Math.floor(raw / 10) + 1);
  return { raw, score: Math.round(raw), tier };
}

export interface Priority { category: string; pct: number; gapCost: number; lines: string[] }
export function priorities(qs: Question[], a: Answers, cats: CategoryResult[]) {
  const ranked = [...cats]
    .map((c) => ({ c, gap: (1 - c.pct) * c.weight }))
    .sort((x, y) => y.gap - x.gap || y.c.weight - x.c.weight)
    .slice(0, 3);
  const seen = seenAnswers(qs, a);
  const list: Priority[] = ranked.map(({ c, gap }) => {
    const mine = seen.filter((s) => s.q.category === c.name);
    let pick = mine.filter((s) => s.pos <= 0.5).sort((x, y) => x.pos - y.pos || x.q.n - y.q.n).slice(0, 3);
    if (pick.length === 0 && mine.length) pick = [[...mine].sort((x, y) => x.pos - y.pos || x.q.n - y.q.n)[0]];
    return {
      category: c.name, pct: c.pct, gapCost: gap,
      lines: pick.map((s) => s.q.options[s.idx].priorityLine ?? ""),
    };
  });
  // The count follows the list, so fewer qualifying categories never read as "top 3" (docx v4, Ryan's page).
  const heading = list.length && list[0].pct < 2 / 3 ? `Your top ${list.length} priorities` : "Where there's still room to tighten";
  return { heading, list };
}

export type Zone = "Leverage" | "Burnout" | "Stagnant" | "Danger";
export function growthCapacity(qs: Question[], a: Answers) {
  const seen = seenAnswers(qs, a);
  const avg = (axes: Axis[]) => {
    const m = seen.filter((s) => axes.includes(s.q.axis));
    return m.length ? (m.reduce((t, s) => t + s.pos, 0) / m.length) * 100 : 0;
  };
  const growth = avg(["growth", "both"]);
  const capacity = avg(["capacity", "both"]);
  const hiG = growth >= 50, hiC = capacity >= 50;
  const zone: Zone = hiG && hiC ? "Leverage" : hiG ? "Burnout" : hiC ? "Stagnant" : "Danger";
  return { growth, capacity, zone };
}

/** Owner-dependence: average position (0..100) over the six Leadership questions plus two People ones. */
export function ownerDependence(qs: Question[], a: Answers): number | null {
  const refs = new Set(["key_person_disruption", "key_employee_agreements"]);
  const m = seenAnswers(qs, a).filter((s) => s.q.category === "Leadership & Dependency" || refs.has(s.q.ref));
  return m.length ? (m.reduce((t, s) => t + s.pos, 0) / m.length) * 100 : null;
}

// ---------------------------------------------------------------- value range

export interface Industry { name: string; adj: number }
export interface ValueInputs {
  ebitda?: number; revenueActual?: number; revenueRangeIdx?: number;
  industry: Industry; earningsType?: number; // 0 added back, 1 market salary, 2 not sure
  realEstateIdx?: number; realEstateValue?: number; rentGap?: number;
  hardAssets?: number; debt?: number; ownerDependencePct: number | null;
}
const REVENUE_RANGES: Array<[number, number]> = [
  [0, 1e6], [1e6, 2.5e6], [2.5e6, 5e6], [5e6, 1e7], [1e7, 2e7], [2e7, 3e7], [3e7, 4e7], [4e7, 5e7], [5e7, Infinity],
];
const ibba = (e: number) => (e < 5e5 ? 2.0 : e < 1e6 ? 3.0 : e < 2e6 ? 3.3 : e < 5e6 ? 4.1 : 5.5);
const bizcomps = (rev: number) => (rev <= 3e5 ? 1.52 : rev <= 7e5 ? 1.61 : 2.16);
function keyPersonRange(pct: number): [number, number] | null {
  if (pct < 20) return [0.2, 0.25];
  if (pct < 40) return [0.15, 0.2];
  if (pct < 60) return [0.1, 0.15];
  if (pct < 75) return [0.05, 0.1];
  if (pct < 85) return [0, 0.05];
  return null;
}

export interface ValueResult {
  shown: boolean; reason?: string;
  multipleLow?: number; multipleHigh?: number; center?: number;
  closedLow?: number; closedHigh?: number;           // value with readiness gaps closed
  todayLow?: number; todayHigh?: number;             // estimated value today
  gapLow?: number; gapHigh?: number;                 // internal only; screen shows one line, no figures
  discount?: [number, number] | null;
  afterDebt?: [number, number]; withRealEstate?: [number, number]; realEstateLine?: number;
  notes: string[];
  revenueBased?: number;                             // team email only, never on screen
}

export function valueRange(i: ValueInputs): ValueResult {
  const notes: string[] = [];
  const none = (reason: string): ValueResult => ({ shown: false, reason, notes });
  if (!i.ebitda || i.ebitda <= 0) return none("no EBITDA entered");

  const rng = i.revenueRangeIdx != null ? REVENUE_RANGES[i.revenueRangeIdx] : undefined;
  // Revenue for the BizComps bucket and the revenue cross-check: the figure entered, otherwise the middle
  // of the revenue range (docx v4, Section 4). "Over $50M" has no top, so $60M is used, as on Ryan's page.
  const rev = i.revenueActual && i.revenueActual > 0
    ? i.revenueActual
    : rng ? (Number.isFinite(rng[1]) ? (rng[0] + rng[1]) / 2 : 6e7) : undefined;
  const salesForBizComps = rev;
  const revCeiling = i.revenueActual ?? rng?.[1];
  if (revCeiling != null && i.ebitda > revCeiling) return none("EBITDA is higher than revenue");

  // Rent: owned or below-market related-party property overstates earnings.
  let e = i.ebitda;
  const rentCase = i.realEstateIdx === 1 || i.realEstateIdx === 3;
  if (rentCase) {
    if (i.rentGap && i.rentGap > 0) e -= i.rentGap;
    else notes.push("Rent is not at market, so the range could run high.");
  }
  if (e <= 0) return none("EBITDA is zero or less after market rent");

  const sources = [ibba(e)];
  if (e < 2e6 && salesForBizComps != null) sources.push(bizcomps(salesForBizComps));
  const center = sources.reduce((t, x) => t + x, 0) / sources.length;
  const lo = Math.min(center * 0.75, ...sources);
  const hi = Math.max(center * 1.25, ...sources);
  const k = 1 + i.industry.adj;
  const multipleLow = lo * k, multipleHigh = hi * k;
  const closedLow = e * multipleLow, closedHigh = e * multipleHigh;

  const discount = i.ownerDependencePct == null ? null : keyPersonRange(i.ownerDependencePct);
  const [dLo, dHi] = discount ?? [0, 0];
  const todayLow = closedLow * (1 - dHi), todayHigh = closedHigh * (1 - dLo);
  const res: ValueResult = {
    shown: true, multipleLow, multipleHigh, center: center * k, closedLow, closedHigh,
    todayLow, todayHigh, discount, notes,
  };
  if (discount) { res.gapLow = dLo * closedLow; res.gapHigh = dHi * closedHigh; }

  if (i.earningsType === 0 && e >= 2e6) notes.push("The real range likely sits lower: this size band is usually priced on EBITDA after a market-rate salary.");
  if (i.earningsType === 1 && e < 2e6) notes.push("The real range likely sits higher: this size band is usually priced on SDE, which adds owner pay back.");

  if (e < 2e6 && rev != null) {
    res.revenueBased = rev * 0.44;
    const mid = e * center * k;
    if (Math.max(mid / res.revenueBased, res.revenueBased / mid) > 1.6)
      notes.push("Earnings and revenue point to different prices. We should sort out the numbers on a call.");
  }
  if (i.hardAssets && i.hardAssets > todayLow)
    notes.push("Equipment, vehicles and inventory can set a floor under the price.");
  if (i.debt && i.debt > 0) res.afterDebt = [Math.max(0, todayLow - i.debt), Math.max(0, todayHigh - i.debt)];
  const owned = i.realEstateIdx != null && i.realEstateIdx >= 1 && i.realEstateIdx <= 3;
  if (owned && i.realEstateValue && i.realEstateValue > 0) {
    res.realEstateLine = i.realEstateValue;
    res.withRealEstate = [todayLow + i.realEstateValue, todayHigh + i.realEstateValue];
  }
  return res;
}

// -------------------------------------------------------------------- contact

export function validateContact(c: { name?: string; company?: string; phone?: string; email?: string }) {
  const errors: Record<string, string> = {};
  if ((c.company ?? "").trim().length < 2) errors.company = "Enter your company name.";
  if ((c.name ?? "").trim().length < 2) errors.name = "Enter your name.";
  let d = (c.phone ?? "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10) errors.phone = "Enter a 10-digit phone number.";
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test((c.email ?? "").trim())) errors.email = "Enter a valid email.";
  return { ok: Object.keys(errors).length === 0, errors };
}

// ------------------------------------------------------------------- one call

export function scoreAssessment(qs: Question[], a: Answers) {
  const cats = categoryResults(qs, a);
  const o = overall(cats);
  return {
    ...o, categories: cats,
    priorities: priorities(qs, a, cats),
    map: growthCapacity(qs, a),
    ownerDependence: ownerDependence(qs, a),
    missing: missingRequired(qs, a),
  };
}
