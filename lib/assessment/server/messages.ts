/**
 * Builds the two emails and the ClickUp task from a saved submission. Pure, so it can be tested.
 * The prospect email and ClickUp never carry dollar figures; only the team email does.
 */
import type { Contact, Evaluation } from "./evaluate.ts";
import { byLowest } from "./publicResult.ts";

export interface Saved { contact: Contact; result: Evaluation; link: string }
export interface Email { to: string[]; subject: string; text: string; html: string; replyTo?: string }

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const pct = (x: number) => `${Math.round(x * 100)}%`;
export function money(n: number): string {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}
const range = (lo?: number, hi?: number) => (lo != null && hi != null ? `${money(lo)} to ${money(hi)}` : "n/a");
export const phoneDisplay = (d: string) => `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;

function htmlPage(blocks: string[]): string {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif;color:#1f2a2e;line-height:1.5">
<div style="max-width:600px;margin:0 auto;background:#ffffff;padding:28px;border-radius:6px">${blocks.join("\n")}</div></body></html>`;
}

function prioritiesText(r: Evaluation): string {
  return r.priorities.list
    .map((p, i) => `${i + 1}. ${p.category} (${pct(p.pct)})\n${p.lines.filter(Boolean).map((l) => `   - ${l}`).join("\n")}`)
    .join("\n");
}
function prioritiesHtml(r: Evaluation): string {
  return `<ol style="padding-left:20px">${r.priorities.list.map((p) =>
    `<li style="margin-bottom:12px"><strong>${esc(p.category)}</strong> (${pct(p.pct)})${
      p.lines.filter(Boolean).length ? `<ul style="margin:6px 0 0;padding-left:18px">${
        p.lines.filter(Boolean).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>`;
}

/** To the prospect: score, tier, description and top priorities. No value figures. */
export function prospectEmail(s: Saved, bookingUrl: string, subject: string): Email {
  const r = s.result;
  const first = s.contact.name.split(/\s+/)[0];
  const book = bookingUrl
    ? `When you're ready, book a call with Ryan to talk through what to tackle first: ${bookingUrl}`
    : "Reply to this email if you'd like to talk through what to tackle first.";
  const text = [
    `Hi ${first},`,
    "",
    `Thanks for taking the True Heartland Readiness Assessment for ${s.contact.company}.`,
    "",
    `Your Readiness Score: ${r.score} out of 100`,
    `Tier ${r.tier}: ${r.tierName}`,
    r.tierDescription,
    "",
    r.priorities.heading,
    prioritiesText(r),
    "",
    `See your full results: ${s.link}`,
    "",
    book,
    "",
    "True Heartland Consulting",
  ].join("\n");
  const html = htmlPage([
    `<p>Hi ${esc(first)},</p>`,
    `<p>Thanks for taking the True Heartland Readiness Assessment for ${esc(s.contact.company)}.</p>`,
    `<p style="font-size:15px;margin:20px 0 4px">Your Readiness Score</p>`,
    `<p style="font-size:40px;font-weight:bold;margin:0">${r.score}<span style="font-size:18px;font-weight:normal"> / 100</span></p>`,
    `<p style="margin:8px 0 0"><strong>Tier ${r.tier}: ${esc(r.tierName)}</strong></p>`,
    `<p>${esc(r.tierDescription)}</p>`,
    `<h2 style="font-size:18px;margin-top:24px">${esc(r.priorities.heading)}</h2>`,
    prioritiesHtml(r),
    `<p><a href="${esc(s.link)}" style="color:#7a3b2e">See your full results</a></p>`,
    bookingUrl
      ? `<p style="margin-top:24px"><a href="${esc(bookingUrl)}" style="display:inline-block;background:#1f2a2e;color:#ffffff;padding:12px 20px;border-radius:4px;text-decoration:none">Book a call with Ryan</a></p>`
      : `<p>Reply to this email if you'd like to talk through what to tackle first.</p>`,
    `<p style="margin-top:24px">True Heartland Consulting</p>`,
  ]);
  return { to: [s.contact.email], subject, text, html };
}

/** Team-only lines about the ballpark value. Includes the revenue-based figure only when the cross-check note fires. */
function valueLines(r: Evaluation): string[] {
  const v = r.value;
  if (!v.shown) return [`Ballpark value: not shown (${v.reason ?? "no EBITDA"})`];
  const lines = [
    `Estimated value today: ${range(v.todayLow, v.todayHigh)}`,
    `With readiness gaps closed: ${range(v.closedLow, v.closedHigh)}`,
    `Multiple: ${v.multipleLow?.toFixed(2)}x to ${v.multipleHigh?.toFixed(2)}x`,
  ];
  if (v.gapLow != null && v.gapHigh != null) lines.push(`Readiness gap: ${range(v.gapLow, v.gapHigh)}`);
  if (v.afterDebt) lines.push(`After business debt: ${range(...v.afterDebt)}`);
  if (v.withRealEstate) lines.push(`Including real estate: ${range(...v.withRealEstate)}`);
  const crossCheck = v.notes.some((n) => n.startsWith("Earnings and revenue point"));
  if (crossCheck && v.revenueBased != null) lines.push(`Revenue-based check (0.44x revenue): ${money(v.revenueBased)}`);
  for (const n of v.notes) lines.push(`Note: ${n}`);
  return lines;
}

/** To Ryan and the site engineer: the full detail, including value figures. */
export function teamEmail(s: Saved, team: string[], template: string): Email {
  const r = s.result, c = s.contact;
  const subject = template.replace("{name}", `${c.name}, ${c.company}`);
  const facts: [string, string][] = [
    ["Company", c.company], ["Name", c.name], ["Email", c.email], ["Phone", phoneDisplay(c.phone)],
    ["Goal", r.goal ?? "n/a"], ["Industry", r.industry ?? "n/a"], ["Revenue range", r.revenueRange ?? "n/a"],
    ["Score", `${r.score} / 100`], ["Tier", `${r.tier}: ${r.tierName}`],
    ["Growth x Capacity", `${r.map.zone} (growth ${Math.round(r.map.growth)}, capacity ${Math.round(r.map.capacity)})`],
    ["Owner dependence", r.ownerDependence == null ? "n/a" : `${Math.round(r.ownerDependence)}`],
  ];
  const cats = byLowest(r.categories).map((k) => `${k.name}: ${pct(k.pct)} (${k.tag})`);
  const value = valueLines(r);
  const text = [
    "New True Heartland Readiness Assessment submission.",
    "",
    ...facts.map(([k, v]) => `${k}: ${v}`),
    "",
    r.priorities.heading,
    prioritiesText(r),
    "",
    "Categories",
    ...cats,
    "",
    ...value,
    "",
    `Result page: ${s.link}`,
  ].join("\n");
  const html = htmlPage([
    `<p><strong>New True Heartland Readiness Assessment submission.</strong></p>`,
    `<table style="border-collapse:collapse">${facts.map(([k, v]) =>
      `<tr><td style="padding:3px 16px 3px 0;color:#5b6468">${esc(k)}</td><td style="padding:3px 0">${esc(v)}</td></tr>`).join("")}</table>`,
    `<h2 style="font-size:17px;margin-top:22px">${esc(r.priorities.heading)}</h2>`,
    prioritiesHtml(r),
    `<h2 style="font-size:17px">Categories</h2><ul>${cats.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`,
    `<h2 style="font-size:17px">Ballpark value (team only)</h2><ul>${value.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`,
    `<p><a href="${esc(s.link)}">Result page</a></p>`,
  ]);
  return { to: team, subject, text, html, replyTo: c.email };
}

/** ClickUp custom field ids on the Assessment Leads list (docs/assessment/ASSESSMENT_RULES.md). */
export const CLICKUP_FIELDS = {
  contactName: "a63ae565-7599-4c9f-8c73-5d4d47ec00b2",
  contactEmail: "8829d93c-f0bf-4de6-84dd-aa3d077c3c50",
  contactPhone: "1b1e6594-4a4f-49d6-8599-fcd13e47f831",
  score: "0c7c3b5c-b4ab-4726-9c78-19d396828d6c",
  tier: "8f03b209-b276-4dd6-9d3f-4d9b6527eedc",
  industry: "5fbe265a-9844-4d9c-873b-c4accc152e51",
  revenueRange: "385cbed0-8c60-434a-94d8-dc42b498679d",
  goal: "79a76d3c-b988-4e7c-9b27-d032b8283093",
  priorities: "b0cdbf09-7953-4772-b8f1-142c7e1c83ee",
  resultLink: "8eb7a248-dcf7-44fc-a562-9404415cca3a",
} as const;

/** The ClickUp task. No dollar figures: not in the fields, not in the description. */
export function clickupTask(s: Saved, assignees: number[]) {
  const r = s.result, c = s.contact;
  const top = r.priorities.list.map((p, i) => `${i + 1}. ${p.category} (${pct(p.pct)})`).join("\n");
  const description = [
    `${c.name} · ${c.email} · ${phoneDisplay(c.phone)}`,
    "",
    `Score ${r.score} / 100 · Tier ${r.tier}: ${r.tierName}`,
    `Growth x Capacity: ${r.map.zone}`,
    "",
    r.priorities.heading,
    top,
    "",
    "Categories",
    ...byLowest(r.categories).map((k) => `- ${k.name}: ${pct(k.pct)} (${k.tag})`),
    "",
    `Result page: ${s.link}`,
  ].join("\n");
  const fields: { id: string; value: string | number }[] = [
    { id: CLICKUP_FIELDS.contactName, value: c.name },
    { id: CLICKUP_FIELDS.contactEmail, value: c.email },
    { id: CLICKUP_FIELDS.contactPhone, value: `+1${c.phone}` },
    { id: CLICKUP_FIELDS.score, value: r.score },
    { id: CLICKUP_FIELDS.tier, value: `${r.tier}: ${r.tierName}` },
    { id: CLICKUP_FIELDS.priorities, value: top },
    { id: CLICKUP_FIELDS.resultLink, value: s.link },
  ];
  if (r.industry) fields.push({ id: CLICKUP_FIELDS.industry, value: r.industry });
  if (r.revenueRange) fields.push({ id: CLICKUP_FIELDS.revenueRange, value: r.revenueRange });
  if (r.goal) fields.push({ id: CLICKUP_FIELDS.goal, value: r.goal });
  return { name: c.company, description, assignees, custom_fields: fields };
}

/** The same task without the phone custom field, for when ClickUp rejects the number. */
export function withoutPhoneField<T extends { custom_fields: { id: string }[] }>(task: T): T {
  return { ...task, custom_fields: task.custom_fields.filter((f) => f.id !== CLICKUP_FIELDS.contactPhone) };
}
