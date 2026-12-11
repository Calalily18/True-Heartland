// Run: node --test scoring.test.ts   (Node 22.6+ with --experimental-strip-types, or Node 23.6+)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  scoreAssessment, valueRange, validateContact, tagFor, isShown, seenAnswers,
  type Question, type Answers,
} from "./scoring.ts";

const qs: Question[] = JSON.parse(readFileSync(new URL("./questions.json", import.meta.url), "utf8"));
const content = JSON.parse(readFileSync(new URL("./content.json", import.meta.url), "utf8"));
const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

/** Build answers that earn exactly `target[category]` points in each category. */
function answersFor(target: Record<string, number>, base: Answers = { model: 0 }): Answers {
  const a: Answers = { ...base };
  for (const [cat, pts] of Object.entries(target)) {
    let left = pts;
    for (const q of qs.filter((x) => x.scored && x.category === cat && isShown(x, a))) {
      if (q.options.length === 4) { a[q.ref] = 0; continue; }
      const give = Math.min(4, left); a[q.ref] = give; left -= give;
    }
    assert.equal(left, 0, `could not place points for ${cat}`);
  }
  return a;
}
const DOC = {
  "Leadership & Dependency": 15, "Financial Health": 17, "Sales & Customer Concentration": 17,
  "Marketing": 14, "Operations & Systems": 17, "People & Culture": 18, "Legal & Risk": 14,
  "Growth & Exit Planning": 15,
};

test("question bank matches the doc's own counts", () => {
  const sc = qs.filter((q) => q.scored);
  assert.equal(qs.length, 83);
  assert.equal(sc.length, 60);
  assert.equal(sc.filter((q) => q.allowNA).length, 19);
  assert.equal(sc.filter((q) => q.axis === "growth").length, 20);
  assert.equal(sc.filter((q) => q.axis === "capacity").length, 32);
  assert.equal(sc.filter((q) => q.axis === "both").length, 7);
  assert.ok(sc.every((q) => q.options.every((o) => o.priorityLine)));
});

test("doc worked example: overall 56, tier 6 (Gaining Traction)", () => {
  const r = scoreAssessment(qs, answersFor(DOC));
  assert.deepEqual(r.missing, []);
  near(r.raw, 56.333, 0.01);
  assert.equal(r.score, 56);
  assert.equal(r.tier, 6);
  assert.equal(content.tiers[r.tier - 1][0], "Gaining Traction");
  const fin = r.categories.find((c) => c.name === "Financial Health")!;
  assert.equal(fin.max, 40); near(fin.pct, 0.425, 0.001);
  assert.equal(r.categories.find((c) => c.name === "Operations & Systems")!.max, 36); // 9 seen
});

test("priorities: top three by gap cost, ties to higher weight", () => {
  const r = scoreAssessment(qs, answersFor(DOC));
  assert.deepEqual(r.priorities.list.map((p) => p.category),
    ["Financial Health", "Operations & Systems", "Leadership & Dependency"]);
  assert.equal(r.priorities.heading, "Your top 3 priorities");
  assert.ok(r.priorities.list.every((p) => p.lines.length >= 1 && p.lines.length <= 3));
});

test("N/A answers drop out; a category that is all N/A drops and weights re-blend", () => {
  const a = answersFor(DOC);
  for (const q of qs.filter((x) => x.category === "People & Culture")) a[q.ref] = "na";
  const r = scoreAssessment(qs, a);
  assert.ok(!r.categories.some((c) => c.name === "People & Culture"));
  const rest = 17.5 * 0.625 + 17.5 * 0.425 + 8 * 0.53125 + 7 * 0.5 + 15 * (17 / 36) + 5 * 0.5 + 15 * 0.625;
  near(r.raw, (rest / 85) * 100, 0.01);
});

test("perfect and empty scores", () => {
  const best: Answers = { model: 0 };
  const worst: Answers = { model: 0 };
  for (const q of qs.filter((x) => x.scored && isShown(x, best))) { best[q.ref] = q.options.length - 1; worst[q.ref] = 0; }
  const b = scoreAssessment(qs, best), w = scoreAssessment(qs, worst);
  assert.equal(b.score, 100); assert.equal(b.tier, 10);
  assert.equal(w.score, 0); assert.equal(w.tier, 1);
  assert.equal(b.priorities.heading, "Where there's still room to tighten");
});

test("show-if: service-based sees client_length, not supply_chain", () => {
  const svc: Answers = { model: 1 };
  const prod: Answers = { model: 0 };
  const mix: Answers = { model: 2 };
  const seen = (a: Answers) => seenAnswers(qs, Object.fromEntries(qs.filter((q) => q.scored).map((q): [string, Answers[string]] => [q.ref, 0]).concat(Object.entries(a)))).map((s) => s.q.ref);
  const ops = (a: Answers) => seen(a).filter((r) => ["supply_chain", "client_length"].includes(r));
  assert.deepEqual(ops(svc), ["client_length"]);
  assert.deepEqual(ops(prod), ["supply_chain"]);
  assert.deepEqual(ops(mix), ["supply_chain"]);
});

test("map: all-high is Leverage, all-low is Danger, axis uses 50 as the line", () => {
  const hi: Answers = { model: 0 };
  const lo: Answers = { model: 0 };
  for (const q of qs.filter((x) => x.scored)) { hi[q.ref] = q.options.length - 1; lo[q.ref] = 0; }
  assert.equal(scoreAssessment(qs, hi).map.zone, "Leverage");
  assert.equal(scoreAssessment(qs, lo).map.zone, "Danger");
});

test("tags in thirds", () => {
  assert.equal(tagFor(1 / 3), "Needs work");
  assert.equal(tagFor(0.34), "Developing");
  assert.equal(tagFor(2 / 3), "Developing");
  assert.equal(tagFor(0.67), "Strong");
});

test("doc value worked example: $800K EBITDA, prof. services, $4M sales, 50% owner dependence", () => {
  const ind = content.industries.find((i: { name: string }) => i.name.startsWith("Professional"));
  const v = valueRange({ ebitda: 800000, revenueActual: 4e6, industry: ind, ownerDependencePct: 50 });
  assert.ok(v.shown);
  near(v.multipleLow!, 2.03175, 0.0001); near(v.multipleHigh!, 3.38625, 0.0001);
  near(v.closedLow!, 1625400, 1); near(v.closedHigh!, 2709000, 1);
  near(v.todayLow!, 1381590, 1); near(v.todayHigh!, 2438100, 1);
  near(v.gapLow!, 162540, 1); near(v.gapHigh!, 406350, 1);
  assert.deepEqual(v.notes, []);                        // 1.8M vs 2.2M is inside 1.6x
  near(v.revenueBased!, 1760000, 1);                    // team email only
});

test("value gates: EBITDA above revenue, no EBITDA, rent wipes out earnings", () => {
  const ind = { name: "Other", adj: 0 };
  assert.equal(valueRange({ industry: ind, ownerDependencePct: 50 }).shown, false);
  assert.equal(valueRange({ ebitda: 5e6, revenueActual: 4e6, industry: ind, ownerDependencePct: 50 }).shown, false);
  assert.equal(valueRange({ ebitda: 300000, revenueRangeIdx: 0, realEstateIdx: 1, rentGap: 400000, industry: ind, ownerDependencePct: 50 }).shown, false);
});

test("at $2M+ only IBBA applies; 85%+ owner independence means no discount", () => {
  const ind = { name: "Other", adj: 0 };
  const v = valueRange({ ebitda: 3e6, revenueActual: 20e6, industry: ind, ownerDependencePct: 90 });
  near(v.multipleLow!, 4.1 * 0.75, 0.0001); near(v.multipleHigh!, 4.1 * 1.25, 0.0001);
  assert.equal(v.discount, null); assert.equal(v.todayLow, v.closedLow); assert.equal(v.gapLow, undefined);
});

test("contact gate", () => {
  assert.ok(validateContact({ name: "Jo", company: "Acme", phone: "(555) 123-4567", email: "a@b.co" }).ok);
  assert.ok(validateContact({ name: "Jo", company: "Acme", phone: "1-555-123-4567", email: "a@b.co" }).ok);
  const bad = validateContact({ name: "J", phone: "12345", email: "a@b" });
  assert.deepEqual(Object.keys(bad.errors).sort(), ["company", "email", "name", "phone"]);
});

test("no revenue figure entered: the middle of the revenue range feeds BizComps and the cross-check", () => {
  const ind = { name: "Other", adj: 0 };
  // $2.5M to $5M: middle $3.75M, over $700K, so BizComps 2.16x. Center (3.0 + 2.16) / 2 = 2.58x.
  const v = valueRange({ ebitda: 800000, revenueRangeIdx: 2, industry: ind, ownerDependencePct: 50 });
  assert.ok(v.shown);
  near(v.multipleLow!, 2.58 * 0.75, 0.0001); near(v.multipleHigh!, 2.58 * 1.25, 0.0001);
  near(v.revenueBased!, 3.75e6 * 0.44, 1);               // midpoint x 0.44
  assert.deepEqual(v.notes, []);                         // 2.064M vs 1.65M: within 1.6x
  // Under $1M: middle $500K, so BizComps 1.61x. IBBA 2.0x. Center 1.805x.
  const s = valueRange({ ebitda: 300000, revenueRangeIdx: 0, industry: ind, ownerDependencePct: 50 });
  near(s.multipleLow!, 1.805 * 0.75, 0.0001); near(s.multipleHigh!, 1.805 * 1.25, 0.0001);
  // 541.5K from earnings vs 220K from revenue: more than 1.6x apart, so the soft note shows.
  assert.ok(s.notes.some((x) => x.startsWith("Earnings and revenue point to different prices")));
  // Over $50M has no top: $60M is used, so BizComps 2.16x. IBBA 3.3x.
  const b = valueRange({ ebitda: 1.5e6, revenueRangeIdx: 8, industry: ind, ownerDependencePct: 50 });
  near(b.multipleLow!, 2.73 * 0.75, 0.0001); near(b.multipleHigh!, 2.73 * 1.25, 0.0001);
  // No revenue at all: IBBA alone.
  const n = valueRange({ ebitda: 800000, industry: ind, ownerDependencePct: 50 });
  near(n.multipleLow!, 3.0 * 0.75, 0.0001); near(n.multipleHigh!, 3.0 * 1.25, 0.0001);
});

test("priorities heading counts the categories actually listed", () => {
  // Two categories only (everything else N/A or unseen): the heading must not say 3.
  const few = qs.filter((q) => q.category === "Legal & Risk" || q.category === "Marketing");
  const a = Object.fromEntries(few.filter((q) => q.scored).map((q) => [q.ref, 0]));
  const r = scoreAssessment(few, a);
  assert.equal(r.priorities.list.length, 2);
  assert.equal(r.priorities.heading, "Your top 2 priorities");
});
