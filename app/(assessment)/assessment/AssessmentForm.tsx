"use client";

/**
 * The question flow in Ryan's design. Collects answers by option position, then posts them to
 * /api/assessment/submit, which validates, scores and saves them. Nothing is scored here.
 */
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormQuestion } from "@/lib/assessment/form";

type Value = number | "na" | number[] | string;
type Contact = { name: string; company: string; phone: string; email: string };

const NA_TEXT = "Not applicable to my business";
// Cloudflare's always-passes test key, used only when no site key is configured (local work).
const TEST_SITE_KEY = "1x00000000000000000000AA";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

/** Typed dollar entries become numbers; empty or invalid entries count as unanswered. */
function toNumber(v: Value | undefined): number | undefined {
  if (typeof v !== "string") return undefined;
  const n = Number(v.replace(/[$,\s]/g, ""));
  return v.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

function shown(q: FormQuestion, a: Record<string, Value>): boolean {
  if (!q.showIf) return true;
  const raw = a[q.showIf.ref];
  const v = typeof raw === "string" ? toNumber(raw) : raw;
  if (q.showIf.answered) return typeof v === "number" && v > 0;
  return typeof v === "number" && (q.showIf.anyOf ?? []).includes(v);
}

const phoneDigits = (v: string) => {
  let d = v.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  return d;
};
function contactErrors(c: Contact): Partial<Contact> {
  const e: Partial<Contact> = {};
  if (c.name.trim().length < 2) e.name = "Enter your name.";
  if (c.company.trim().length < 2) e.company = "Enter your company name.";
  if (phoneDigits(c.phone).length !== 10) e.phone = "Enter a 10-digit phone number.";
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(c.email.trim())) e.email = "Enter a valid email.";
  return e;
}

export function AssessmentForm({ questions, contactNote, turnstileSiteKey, intro }: {
  questions: FormQuestion[]; contactNote: string; turnstileSiteKey: string; intro: React.ReactNode;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Value>>({});
  const [contact, setContact] = useState<Contact>({ name: "", company: "", phone: "", email: "" });
  const [touched, setTouched] = useState<Partial<Record<keyof Contact, boolean>>>({});
  const [idx, setIdx] = useState(0); // index into `questions`
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [scriptReady, setScriptReady] = useState(false);
  const captchaBox = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visible = useMemo(
    () => questions.map((q, i) => ({ q, i })).filter(({ q }) => shown(q, answers)).map(({ i }) => i),
    [questions, answers],
  );
  const q = questions[idx];
  const pos = visible.indexOf(idx);
  const isLast = pos === visible.length - 1;
  const multiOwner = typeof answers.owners === "number" && answers.owners >= 2;
  const questionText = (multiOwner && q.multiOwner?.text) || q.text;
  const optionText = (i: number) => (multiOwner && q.multiOwner?.options[String(i)]) || q.options[i];

  const go = useCallback((to: number) => {
    setIdx(to);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const next = useCallback((a: Record<string, Value> = answers) => {
    const vis = questions.map((x, i) => ({ x, i })).filter(({ x }) => shown(x, a)).map(({ i }) => i);
    const after = vis.find((i) => i > idx);
    if (after !== undefined) go(after);
  }, [answers, questions, idx, go]);

  const back = () => {
    const before = [...visible].reverse().find((i) => i < idx);
    if (before !== undefined) go(before);
  };

  useEffect(() => () => { if (advanceTimer.current) clearTimeout(advanceTimer.current); }, []);

  // Turnstile renders once the contact step is on screen and the script has loaded.
  useEffect(() => {
    if (q.kind !== "contact" || !scriptReady || !captchaBox.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(captchaBox.current, {
      sitekey: turnstileSiteKey || TEST_SITE_KEY,
      callback: (t: string) => setCaptcha(t),
      "expired-callback": () => setCaptcha(""),
      "error-callback": () => setCaptcha(""),
    });
    return () => {
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
      setCaptcha("");
    };
  }, [q.kind, scriptReady, turnstileSiteKey]);

  const choose = (v: number | "na") => {
    const a = { ...answers, [q.ref]: v };
    setAnswers(a);
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const at = idx;
    // A short beat so the choice is visible before the next question appears.
    advanceTimer.current = setTimeout(() => { if (at === idx) next(a); }, 250);
  };

  const toggle = (i: number) => {
    const cur = Array.isArray(answers[q.ref]) ? (answers[q.ref] as number[]) : [];
    const nextSet = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort((x, y) => x - y);
    setAnswers((a) => {
      const copy = { ...a };
      if (nextSet.length) copy[q.ref] = nextSet; else delete copy[q.ref];
      return copy;
    });
  };

  const cErrors = contactErrors(contact);
  const stepValid = (() => {
    const v = answers[q.ref];
    if (q.kind === "contact") return Object.keys(cErrors).length === 0 && !!captcha;
    if (q.kind === "choice") return v !== undefined;
    if (q.kind === "multi") return Array.isArray(v) && v.length > 0;
    if (q.kind === "number") return v === undefined || v === "" || toNumber(v) !== undefined;
    return true;
  })();

  async function submit() {
    setSending(true);
    setError(null);
    const payload: Record<string, number | "na" | number[]> = {};
    for (const x of questions) {
      if (x.kind === "contact" || !shown(x, answers)) continue;
      const v = answers[x.ref];
      if (x.kind === "number") { const n = toNumber(v); if (n !== undefined) payload[x.ref] = n; }
      // "na" (Not applicable) is the only text answer a choice can hold; number inputs are handled above.
      else if (v === "na" || typeof v === "number" || Array.isArray(v)) payload[x.ref] = v;
    }
    try {
      const res = await fetch("/api/assessment/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Finishing the contact step, with the follow-up notice shown on it, is the consent.
        body: JSON.stringify({ answers: payload, contact, consent: true, captchaToken: captcha }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok && j.token) {
        router.push(`/assessment/result/${j.token}`);
        return;
      }
      const missing = Object.keys(j.fields ?? {}).filter((k) => !(k in contact));
      if (missing.length) {
        const first = questions.findIndex((x) => missing.includes(x.ref));
        if (first >= 0) go(first);
      }
      setError(j.error || "Something went wrong. Please try again.");
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
    }
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    setCaptcha("");
    setSending(false);
  }

  const field = (key: keyof Contact, label: string, type: string, auto: string, placeholder: string) => (
    <>
      <label className="rq-label" htmlFor={`c-${key}`}>{label}</label>
      <input
        id={`c-${key}`} type={type} className="rq-input" autoComplete={auto} placeholder={placeholder}
        value={contact[key]} maxLength={200}
        onChange={(e) => setContact((c) => ({ ...c, [key]: e.target.value }))}
        onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
        onKeyDown={(e) => { if (e.key === "Enter" && stepValid && !sending) { e.preventDefault(); submit(); } }}
        aria-invalid={!!(touched[key] && cErrors[key])}
      />
      {touched[key] && cErrors[key] && <div className="rq-error">{cErrors[key]}</div>}
    </>
  );

  const value = answers[q.ref];
  return (
    <>
      {(
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive"
          onReady={() => setScriptReady(true)} />
      )}
      <div className={`assess-head${pos > 0 ? " compact" : ""}`}>{intro}</div>

      <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.round((pos / visible.length) * 100)}%` }} /></div>
      <div className="progress-label"><span>Step {pos + 1} of {visible.length}</span><span>{q.section}</span></div>

      <div className="quiz-card">
        <div className="q-section">{q.section}</div>
        <h2 className="q-text">{q.kind === "contact" ? "Last step. Where can we reach you?" : questionText}</h2>

        {q.kind === "choice" && (
          <div className="options" role="radiogroup" aria-label={questionText}>
            {q.options.map((_, i) => (
              <button key={i} type="button" role="radio" aria-checked={value === i}
                className={`option-btn${value === i ? " selected" : ""}`} onClick={() => choose(i)}>{optionText(i)}</button>
            ))}
            {q.allowNA && (
              <button type="button" role="radio" aria-checked={value === "na"}
                className={`option-btn na${value === "na" ? " selected" : ""}`} onClick={() => choose("na")}>{NA_TEXT}</button>
            )}
          </div>
        )}

        {q.kind === "multi" && (
          <>
            <div className="options" role="group" aria-label={questionText}>
              {q.options.map((_, i) => {
                const on = Array.isArray(value) && value.includes(i);
                return (
                  <button key={i} type="button" aria-pressed={on} className={`option-btn${on ? " selected" : ""}`}
                    onClick={() => toggle(i)}>{optionText(i)}</button>
                );
              })}
            </div>
            <p className="multi-hint">Pick every one that applies, then press Next.</p>
          </>
        )}

        {q.kind === "number" && (
          <>
            <input
              type="text" inputMode="numeric" className="rq-input" aria-label={questionText}
              placeholder={q.placeholder} value={typeof value === "string" ? value : ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.ref]: e.target.value }))}
              onKeyDown={(e) => { if (e.key === "Enter" && stepValid) { e.preventDefault(); next(); } }}
            />
            <div className="rq-hint">
              {typeof value === "string" && value.trim() !== "" && toNumber(value) === undefined
                ? "Enter a whole dollar amount, like 800000."
                : "Optional. You can skip this and still get your results."}
            </div>
          </>
        )}

        {q.kind === "contact" && (
          <>
            <div className="contact-fields">
              {field("name", "Name", "text", "name", "Your name")}
              {field("company", "Company", "text", "organization", "Your company")}
              {field("phone", "Phone", "tel", "tel", "(555) 555-5555")}
              {field("email", "Email", "email", "email", "you@company.com")}
            </div>
            <div className="captcha" ref={captchaBox} />
            <div className="rq-hint">{contactNote}</div>
          </>
        )}

        {error && <div className="form-error" role="alert">{error}</div>}
      </div>

      <div className="quiz-nav">
        <div>
          <button type="button" className="nav-btn back" onClick={back} style={{ visibility: pos === 0 ? "hidden" : "visible" }}>Back</button>
          {q.kind === "number" && <button type="button" className="nav-btn skip" onClick={() => {
            setAnswers((a) => { const c = { ...a }; delete c[q.ref]; return c; });
            next({ ...answers, [q.ref]: "" });
          }}>Skip this one</button>}
        </div>
        {/* Choice questions advance on click; Next shows there only when coming back to an answered one. */}
        {!(q.kind === "choice" && value === undefined) && (
          <button type="button" className="nav-btn next" disabled={!stepValid || sending}
            onClick={() => (isLast ? submit() : next())}>
            {isLast ? (sending ? "Scoring…" : "See my results") : "Next"}
          </button>
        )}
      </div>
    </>
  );
}
