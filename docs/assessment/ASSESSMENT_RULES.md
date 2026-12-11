# Heartland Readiness Assessment: build spec for Claude Code

Source of truth for scoring and wording: `docs/assessment/Heartland Readiness Assessment Questions and Scoring.docx`.
This file turns it into build work. If this file and the docx disagree, the docx wins, and the difference goes in the pull request description.

## Files in this package

| File | What it is |
|---|---|
| `questions.json` | All 83 questions: ref, wording, options, points, priority lines, Growth/Capacity tag, Not-applicable flag, show-if rules, multi-owner wording |
| `content.json` | Weights, 10 tiers, zone text, next-steps text by goal, industry notes and multiples, email wording |
| `scoring.ts` | Pure scoring engine: category %, overall, tier, priorities, Growth x Capacity zone, ballpark value, contact validation |
| `scoring.test.ts` | 13 tests, including both worked examples from the docx (overall 56, tier 6; value $1.4M to $2.4M, gap $162,540 to $406,350) |

Run the tests with `npm test` (Node 22.12 or newer). The files live in `lib/assessment/`. The scoring code runs on the server only. The browser sends raw answers and the server scores them.

## Rules the code enforces (docx section in brackets)

1. Each scored answer earns 0 to 4 points by position in the list, evenly spaced (a 4-option question earns 0, 1.33, 2.67, 4). [2]
2. Category % = points earned / (4 x scored questions the person saw). Not-applicable answers (19 questions) are left out. A category with every question N/A is dropped and the weights re-blend. [2, change log]
3. Overall = sum(category % x weight) / sum(weights of categories that apply), x 100. Weights: Leadership 17.5, Financial 17.5, Sales 8, Marketing 7, Operations 15, People 15, Legal 5, Growth and Exit 15. [1]
4. Tier = one per ten points of the **unrounded** score, 100 is tier 10. Tag per category: one-third or lower Needs work, up to two-thirds Developing, above that Strong. [2]
5. Priorities = top 3 categories by (1 - category %) x weight, ties to the higher weight. Heading is "Your top 3 priorities" if the top one is under two-thirds, else "Where there's still room to tighten". Under each, up to 3 answers at or below the midpoint, lowest first, using the priority line; if none, the single lowest. [2]
6. Growth x Capacity: average answer position over questions tagged Growth or Both (growth axis) and Capacity or Both (capacity axis). 50 or more is high. Leverage = high/high, Burnout = high growth/low capacity, Stagnant = low growth/high capacity, Danger = low/low. `owner_goals` counts toward neither. [3]
7. Show-if: `paid_channels` and `paid_budget` need `marketing_mix` of "Mostly organic with some paid" or more paid. `supply_chain` needs Product-based or Mix. `client_length` needs Service-based. `successor_dev` and `valued_recently` follow `exit_intent`. `earnings_type` needs an EBITDA figure. `real_estate_value` and `rent_gap` follow `real_estate`. Each respondent sees 9 Operations questions. [5]
8. Multi-owner wording: when `owners` is Two, Three or more, or Multiple plus investors, use `multiOwner.text` and `multiOwner.options[index]` where present. [5]
9. Contact gate: name and company 2 or more characters, phone 10 digits (a leading 1 is allowed), email with a full domain. Nothing but the form shows until all four are valid. Field names are `name`, `company`, `phone`, `email`. Company is required everywhere: the form, the database, ClickUp and both emails. [Change log; decision December 10]
10. Ballpark value: only if EBITDA is entered and not above revenue. BizComps picks its bucket from the actual revenue figure (Q77) if entered, otherwise from the middle of the revenue range (Q4; for "Over $50M", its $50M floor). The revenue cross-check runs only when an actual revenue figure is entered. Two multiples (IBBA by EBITDA band; BizComps by sales, only under $2M of earnings), center = average, range = min(center x 0.75, lowest source) to max(center x 1.25, highest source), then the industry adjustment, then the key-person discount from the owner-dependence score. The screen shows two ranges and one Readiness Gap line with no figures. The revenue-based check figure goes to the team email only. [4]

## Submission workflow (Option A)

On `POST /api/assessment/submit`:

1. Validate the payload and the contact fields. Rate-limit by IP. Verify the captcha.
2. Score with `scoreAssessment` and `valueRange`. Never accept a score from the client.
3. **Save first.** Insert one row in `assessment_submissions` with the answers, the result, the contact details and a random result token (at least 128 bits). Return the result to the browser right away.
4. Queue three follow-up steps, each recorded in `submission_steps` (`pending`, `done` or `failed`, attempts, last error), each retryable on its own:
   - `email_prospect`: the prospect's result email, from your domain, with the booking link to Ryan. It carries the score, tier, tier description and top 3 priorities. No ballpark value, no gap figures, no revenue-based figure.
   - `clickup_lead`: a task in the leads list, assigned to Ryan and you, named after the company, with contact, score, tier, category tags and the result link.
   - `notify_team`: an email to Ryan and you with the full detail: contact, goal, industry, revenue range, score, tier, top 3, category %, ballpark value, and the revenue-based figure when the cross-check fires.
5. A retry job (a Vercel cron every 15 minutes) picks up failed steps, up to 5 attempts, then flags the row for a person.

Step 3 never waits on step 4. If ClickUp or the email service is down, the prospect still gets their result.

## Data model (Supabase, staging first)

- `assessment_submissions`: `id`, `created_at`, `token`, `name`, `company`, `phone`, `email`, `industry`, `revenue_range`, `exit_intent`, `score`, `tier`, `answers jsonb`, `result jsonb`, `consent_at`, `org_id` (null for now, kept for the portal).
- `submission_steps`: `submission_id`, `step`, `status`, `attempts`, `last_error`, `done_at`.
- Row-level security on both tables with no policy for anon or authenticated users. Only the server (service role) reads and writes. The result page looks up by token on the server.
- Dollar answers (EBITDA, revenue, debt, property) stay in `answers` only. They are not sent to PostHog, ClickUp custom fields, or logs.

## ClickUp list (created December 10)

List **Assessment Leads**, id `1800620000003105`, in the Sales folder. Task name = the company. Custom fields:

| Field | Type | Id |
|---|---|---|
| Contact name | short text | `a63ae565-7599-4c9f-8c73-5d4d47ec00b2` |
| Contact email | email | `8829d93c-f0bf-4de6-84dd-aa3d077c3c50` |
| Contact phone | phone | `1b1e6594-4a4f-49d6-8599-fcd13e47f831` |
| Score | number | `0c7c3b5c-b4ab-4726-9c78-19d396828d6c` |
| Tier | short text | `8f03b209-b276-4dd6-9d3f-4d9b6527eedc` |
| Industry | short text | `5fbe265a-9844-4d9c-873b-c4accc152e51` |
| Revenue range | short text | `385cbed0-8c60-434a-94d8-dc42b498679d` |
| Stated goal | short text | `79a76d3c-b988-4e7c-9b27-d032b8283093` |
| Top priorities | text | `b0cdbf09-7953-4772-b8f1-142c7e1c83ee` |
| Result link | url | `8eb7a248-dcf7-44fc-a562-9404415cca3a` |

No dollar figures (EBITDA, value) go into ClickUp. Env var: `CLICKUP_LEADS_LIST_ID=1800620000003105`.

## Where Google Workspace and Zapier fit

- **Google Workspace** (needed): your mailboxes on `trueheartlandconsulting.com`; a group alias such as `assessments@` that delivers to Ryan and you; Ryan's Calendar booking page for the "connect with Ryan" link; and the SPF, DKIM and DMARC records at GoDaddy. If a transactional email service also sends results, there must be one SPF record that includes both senders.
- **Zapier** (optional): the code can do ClickUp and email itself, which is more reliable and cheaper per run. Keep Zapier as a fallback: the app posts to a Zapier catch hook if a step has failed 5 times, and a Zap creates the ClickUp task. Do not make it the main path.
- **Keys** go in Vercel environment variables, never in chat: `SUPABASE_SERVICE_ROLE_KEY`, `CLICKUP_API_TOKEN`, the email service key, the captcha secret.

## Decisions (settled December 10)

- Eight categories, not seven. Sales 8 and Marketing 7 weights approved for now.
- Rounding stays as built: tier from the unrounded score.
- The prospect email carries score, tier and priorities only. The ballpark value stays off it.
- Company is a required contact field everywhere. The docx now says so too.
- BizComps and the revenue cross-check follow docx v4: with no actual revenue figure both use the middle of the revenue range, and "Over $50M" counts as $60M (December 11). The "EBITDA cannot exceed revenue" check uses the top of the Q4 range when no figure is entered.
- Results are emailed from the server (`email_prospect` and `notify_team`), not through a draft in the visitor's own mail app as the docx describes.
- `team_roles` ("Which of these roles exist… Select all that apply") is multi-select, as its wording says. `questions.json` had it as a single choice. It is unscored, so no score changes.
- Results page and prospect email wording not in the docx lives in `content.json` under `result`: the email subject, the value heading and intro, the two range labels, the Readiness Gap line, and the disclaimer. The disclaimer frames the value section as a ballpark of how operational gaps could lower the price at a sale or cost efficiency today, not an appraisal.
- No other working rules yet.

## Docx v4 (December 11)

The docx in `docs/assessment/` is now version 4, from Ryan, with his branded page. It was written from his own copy, so three points revert decisions already made. The code keeps the decisions, and they win over v4:

- Contact: four fields (name, company, phone, email), all required. v4 says three.
- Results are emailed from the server. v4 still describes the draft-email button, which the site does not have.
- Eight categories, and a category drops out when every answer in it is Not applicable. v4 Section 2 still says "all seven categories always apply".

Taken from v4: the name "The True Heartland Readiness Assessment"; the opening screen copy (Section 7, with company added to the small print); the brand colours and fonts, light only; the full breakdown and the team email's category list run lowest score first; the priorities heading counts the categories listed ("Your top 2 priorities" when only two qualify); the revenue cross-check runs on the range midpoint when no figure is entered.

The page lives in `app/(assessment)/`. Questions come from `questions.json`, the browser sends answer positions to `/api/assessment/submit`, and the result page renders what the server scored. "Book a Discovery Call" uses `ASSESSMENT_BOOKING_URL`, or an email to info@ until that is set.

## Still open, low risk

1. Burnout and Danger zone text is flagged in the docx as claiming more than a short quiz supports. It is used as written.
2. "Not applicable" is not listed as an option in the docx. The form must add it to the 19 flagged questions.
3. N/A answers are also left out of the Growth and Capacity averages and the owner-dependence score.
4. The equipment note compares the entered value with the low end of "estimated value today".
5. The docx wording is marked as drafts for review.

## First prompt for Claude Code

> Read `CLAUDE.md`, `HANDOFF.md` and `ASSESSMENT_RULES.md`. Add the four files to `lib/assessment/` on a new branch `feat/assessment-engine`. Run the tests. Do not change the scoring rules; if something looks wrong, tell me. Then diff the current assessment page against `questions.json` and `content.json` and list every question or wording difference before editing anything. Open a pull request. Do not merge.
