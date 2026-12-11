/**
 * What the assessment screens need from questions.json, and nothing more: no points, no priority
 * lines, no scoring. The browser collects answers; the server scores them.
 */
import questions from "./questions.json";
import type { Question } from "./scoring.ts";

export interface FormQuestion {
  n: number;
  ref: string;
  text: string;
  kind: Question["kind"];
  section: string;
  allowNA: boolean;
  optional: boolean;
  showIf: Question["showIf"];
  options: string[];
  multiOwner: { text: string | null; options: Record<string, string> } | null;
  placeholder?: string;
}

/** Section labels shown above each question, as on Ryan's page (docx v4). */
const UNSCORED_SECTIONS: Record<string, string> = {
  owners: "About the business", industry: "About the business", model: "About the business",
  revenue_range: "About the business", headcount: "About the business",
  years_in_business: "About the business", team_roles: "About the business",
  sales_team_size: "Sales & customer concentration",
  marketing_mix: "Marketing", paid_channels: "Marketing", paid_budget: "Marketing",
  exit_intent: "Growth & exit planning", successor_dev: "Growth & exit planning",
  valued_recently: "Growth & exit planning",
  contact: "Get your results",
};

const PLACEHOLDERS: Record<string, string> = {
  ebitda: "e.g. 800000", revenue_actual: "e.g. 4500000", real_estate_value: "e.g. 1200000",
  rent_gap: "e.g. 60000", hard_assets: "e.g. 600000", business_debt: "e.g. 300000",
};

/** "People & Culture" reads as "People & culture" on the page. */
const sentenceCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function sectionFor(q: Question): string {
  if (q.category) return sentenceCase(q.category);
  if (q.kind === "number" || q.ref === "earnings_type" || q.ref === "real_estate") return "Your numbers";
  return UNSCORED_SECTIONS[q.ref] ?? "About the business";
}

type Raw = Question & { multiOwner: FormQuestion["multiOwner"] };

export function formQuestions(): FormQuestion[] {
  return (questions as unknown as Raw[]).map((q) => ({
    n: q.n,
    ref: q.ref,
    text: q.text,
    kind: q.kind,
    section: sectionFor(q),
    allowNA: q.allowNA,
    optional: q.kind === "number",
    showIf: q.showIf,
    options: q.options.map((o) => o.text),
    multiOwner: q.multiOwner,
    ...(PLACEHOLDERS[q.ref] ? { placeholder: PLACEHOLDERS[q.ref] } : {}),
  }));
}
