// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isShown, type Answers, type Question } from "../scoring.ts";
import { evaluate, parseSubmission, type Content } from "./evaluate.ts";
import { CLICKUP_FIELDS, clickupTask, prospectEmail, teamEmail, withoutPhoneField, type Saved } from "./messages.ts";
import { publicResult } from "./publicResult.ts";

const qs: Question[] = JSON.parse(readFileSync(new URL("../questions.json", import.meta.url), "utf8"));
const content: Content & { email: { subject: string }; result: { prospectSubject: string } } =
  JSON.parse(readFileSync(new URL("../content.json", import.meta.url), "utf8"));

const contact = { name: "Test Person", company: "Example Test Co", phone: "1 (555) 010-0199", email: "Test@Example.com" };

/** A complete set of answers: the middle option everywhere it is shown, plus dollar figures. */
function fullAnswers(extra: Answers = {}): Answers {
  const a: Answers = { ...extra };
  for (const q of qs) {
    if (q.kind === "contact" || a[q.ref] !== undefined || !isShown(q, a)) continue;
    if (q.kind === "choice") a[q.ref] = Math.floor((q.options.length - 1) / 2);
    if (q.kind === "multi") a[q.ref] = [0];
  }
  return a;
}
const withDollars = () => fullAnswers({ ebitda: 800000, revenue_actual: 4_000_000, business_debt: 100000 });
const body = (answers: Answers, over: Record<string, unknown> = {}) =>
  ({ answers, contact, consent: true, captchaToken: "x", ...over });

test("a complete submission parses, with contact cleaned up", () => {
  const p = parseSubmission(qs, body(withDollars()));
  assert.ok(p.ok, JSON.stringify(!p.ok && p));
  if (!p.ok) return;
  assert.equal(p.contact.phone, "5550100199");
  assert.equal(p.contact.email, "test@example.com");
  assert.equal(p.answers.ebitda, 800000);
});

test("consent, contact and required answers are enforced", () => {
  assert.equal(parseSubmission(qs, body(withDollars(), { consent: false })).ok, false);
  const noCompany = parseSubmission(qs, body(withDollars(), { contact: { ...contact, company: " " } }));
  assert.ok(!noCompany.ok && noCompany.fields?.company);
  const a = withDollars();
  delete a.industry;
  const missing = parseSubmission(qs, body(a));
  assert.ok(!missing.ok && missing.fields?.industry === "required");
  const scored = qs.find((q) => q.scored)!;
  const b = withDollars();
  delete b[scored.ref];
  const missingScored = parseSubmission(qs, body(b));
  assert.ok(!missingScored.ok && missingScored.fields?.[scored.ref] === "required");
});

test("bad answers are rejected: unknown refs, out-of-range options, N/A where not allowed, negative dollars", () => {
  assert.equal(parseSubmission(qs, body({ ...withDollars(), not_a_question: 1 })).ok, false);
  const scored = qs.find((q) => q.scored && !q.allowNA)!;
  assert.equal(parseSubmission(qs, body({ ...withDollars(), [scored.ref]: 99 })).ok, false);
  assert.equal(parseSubmission(qs, body({ ...withDollars(), [scored.ref]: "na" })).ok, false);
  assert.equal(parseSubmission(qs, body({ ...withDollars(), ebitda: -5 })).ok, false);
  assert.equal(parseSubmission(qs, { ...body(withDollars()), answers: { ...withDollars(), ebitda: "800000" } }).ok, false);
  const na = qs.find((q) => q.scored && q.allowNA)!;
  assert.ok(parseSubmission(qs, body({ ...withDollars(), [na.ref]: "na" })).ok);
});

test("the roles question takes several answers", () => {
  const p = parseSubmission(qs, body({ ...withDollars(), team_roles: [3, 1, 1] }));
  assert.ok(p.ok && JSON.stringify(p.answers.team_roles) === "[1,3]");
  assert.equal(parseSubmission(qs, body({ ...withDollars(), team_roles: 1 })).ok, false);
});

test("answers to hidden questions are dropped", () => {
  const hidden = qs.find((q) => q.showIf && q.kind === "choice")!;
  const a = fullAnswers();
  // Force the parent to an option that hides the child, then answer the child anyway.
  const parent = qs.find((q) => q.ref === hidden.showIf!.ref)!;
  const hideIdx = parent.options.findIndex((_, i) => !isShown(hidden, { ...a, [parent.ref]: i }));
  if (hideIdx < 0) return;
  const p = parseSubmission(qs, body({ ...a, [parent.ref]: hideIdx, [hidden.ref]: 0 }));
  assert.ok(p.ok && p.answers[hidden.ref] === undefined);
});

function saved(): Saved {
  const p = parseSubmission(qs, body(withDollars()));
  assert.ok(p.ok);
  if (!p.ok) throw new Error();
  return { contact: p.contact, result: evaluate(qs, content, p.answers), link: "https://example.test/assessment/result/tok" };
}
const DOLLARS = /\$\s?\d/;

test("evaluate fills in labels and a value range", () => {
  const r = saved().result;
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.equal(r.tierName, content.tiers[r.tier - 1][0]);
  assert.ok(r.industry && r.goal && r.revenueRange && r.nextSteps);
  assert.equal(r.value.shown, true);
});

test("the prospect email carries score, tier and priorities, and no dollar figures", () => {
  const s = saved();
  const m = prospectEmail(s, "https://calendar.example.test/book", content.result.prospectSubject);
  assert.deepEqual(m.to, ["test@example.com"]);
  assert.equal(m.subject, "Your True Heartland Readiness Assessment results");
  assert.match(m.text, new RegExp(`${s.result.score} out of 100`));
  assert.ok(m.text.includes(s.result.tierName) && m.text.includes(s.result.priorities.list[0].category));
  assert.ok(!DOLLARS.test(m.text.replace(s.result.revenueRange ?? "", "")), m.text);
  assert.ok(!DOLLARS.test(m.html), "html has a dollar figure");
});

test("the ClickUp task has no dollar figures beyond the revenue range field", () => {
  const s = saved();
  const t = clickupTask(s, [1, 2]);
  assert.equal(t.name, "Example Test Co");
  assert.ok(!DOLLARS.test(t.description));
  const others = t.custom_fields.filter((f) => f.value !== s.result.revenueRange);
  assert.ok(others.every((f) => !DOLLARS.test(String(f.value))));
  assert.ok(t.custom_fields.some((f) => f.value === "+15550100199"));
});

test("the team email has the full detail, including the value", () => {
  const s = saved();
  const m = teamEmail(s, ["team@example.test"], content.email.subject);
  assert.equal(m.subject, "Heartland Readiness results: Test Person, Example Test Co");
  assert.equal(m.replyTo, "test@example.com");
  assert.match(m.text, /Estimated value today: \$/);
  assert.match(m.text, /After business debt: \$/);
});

test("emails escape what people type", () => {
  const s = saved();
  s.contact.company = `<script>alert("x")</script>`;
  s.contact.name = "<b>Bob</b>";
  for (const m of [prospectEmail(s, "", "Subject"), teamEmail(s, ["t@example.test"], content.email.subject)]) {
    assert.ok(!m.html.includes("<script>") && !m.html.includes("<b>Bob"));
  }
});

test("the public result leaves out the gap figures and the revenue-based check", () => {
  const r = publicResult(saved().result);
  const json = JSON.stringify(r);
  assert.ok(!json.includes("gapLow") && !json.includes("gapHigh") && !json.includes("revenueBased"));
  assert.ok(r.value.shown && r.value.todayLow > 0);
});

test("withoutPhoneField drops only the phone field; the number stays in the description", () => {
  const task = clickupTask(saved(), [1]);
  const trimmed = withoutPhoneField(task);
  assert.equal(trimmed.custom_fields.length, task.custom_fields.length - 1);
  assert.ok(!trimmed.custom_fields.some((f) => f.id === CLICKUP_FIELDS.contactPhone));
  assert.equal(trimmed.description, task.description);
  assert.match(trimmed.description, /\(\d{3}\) \d{3}-\d{4}/);
});
