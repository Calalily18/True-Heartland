/** Server-only settings for the assessment pipeline. Values live in Vercel; see .env.example. */

export class NotConfiguredError extends Error {
  constructor(names: string[]) {
    super(`Not configured: ${names.join(", ")}`);
  }
}

function need(...names: string[]): string[] {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) throw new NotConfiguredError(missing);
  return names.map((n) => process.env[n] as string);
}

export const env = {
  supabase: () => {
    const [url, key] = need("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");
    return { url, key };
  },
  turnstileSecret: () => need("TURNSTILE_SECRET_KEY")[0],
  hashSecret: () => need("ASSESSMENT_HASH_SECRET")[0],
  cronSecret: () => need("CRON_SECRET")[0],
  gmail: () => {
    const [user, pass, team] = need("GMAIL_USER", "GMAIL_APP_PASSWORD", "ASSESSMENT_TEAM_EMAILS");
    return {
      user, pass,
      // A "send as" alias set up in Gmail, or the mailbox itself.
      from: process.env.ASSESSMENT_EMAIL_FROM || `True Heartland Consulting <${user}>`,
      team: team.split(",").map((s) => s.trim()).filter(Boolean),
      bookingUrl: process.env.ASSESSMENT_BOOKING_URL || "",
    };
  },
  clickup: () => {
    const [token, listId] = need("CLICKUP_API_TOKEN", "CLICKUP_LEADS_LIST_ID");
    const assignees = (process.env.CLICKUP_ASSIGNEE_IDS || "")
      .split(",").map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0);
    return { token, listId, assignees };
  },
};

/** Every setting the pipeline needs. ASSESSMENT_EMAIL_FROM, ASSESSMENT_BOOKING_URL, CLICKUP_ASSIGNEE_IDS and SITE_URL are optional. */
export const REQUIRED = [
  "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TURNSTILE_SECRET_KEY", "ASSESSMENT_HASH_SECRET", "CRON_SECRET",
  "GMAIL_USER", "GMAIL_APP_PASSWORD", "ASSESSMENT_TEAM_EMAILS", "CLICKUP_API_TOKEN", "CLICKUP_LEADS_LIST_ID",
] as const;

/** Names (never values) of required settings this deployment is missing. */
export const missingSettings = () => REQUIRED.filter((n) => !process.env[n]);

/** Public address of this deployment, for result links in emails and ClickUp. */
export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const host = process.env.VERCEL_ENV === "production"
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL;
  return host ? `https://${host}` : "http://localhost:3000";
}
