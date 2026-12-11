# Assessment page vs. `questions.json` and `content.json`

Compares the live page (`public/assessment.html`) with the new spec files in `lib/assessment/`. Questions are matched by id (`steps[].id` on the page, `ref` in the spec). Nothing on the page has been changed.

## 1. Questions in the spec but not on the page

**Summary:** 28 new questions, 2 removed, 4 reworded questions, 22 questions with changed options, 11 with changed priority lines, 2 with changed multi-owner wording.

28 questions are new.

| # | ref | Category | Scored | Question |
|---|---|---|---|---|
| 5 | `headcount` | — | no | “How many people work in the business, counting part-time and the owners?” |
| 6 | `years_in_business` | — | no | “How long has the business been operating?” |
| 7 | `team_roles` | — | no | “Which of these roles exist in the business today? Select all that apply.” |
| 13 | `customer_relationships` | Leadership & Dependency | yes | “Who holds the relationships with your most important customers?” |
| 16 | `addbacks` | Financial Health | yes | “How clean are the books when it comes to personal expenses and one-time items?” |
| 19 | `margin_vs_industry` | Financial Health | yes | “How do your margins compare to others in your industry?” |
| 23 | `revenue_volatility` | Financial Health | yes | “How predictable is your revenue from month to month?” |
| 24 | `sales_team_size` | — | no | “Besides the owners, how many people spend most of their time selling?” |
| 32 | `customer_lifetime_value` | Sales & Customer Concentration | yes | “Do you know the lifetime value of a customer, and do you use it to guide decisions?” |
| 33 | `marketing_mix` | — | no | “Is your marketing mostly paid or organic?” |
| 34 | `paid_channels` | — | no | “Which paid marketing do you use? Select all that apply.” |
| 35 | `paid_budget` | — | no | “Roughly how much do you spend on paid marketing each month?” |
| 36 | `target_customer` | Marketing | yes | “Can you describe your best customer and why they choose you?” |
| 37 | `brand_recognition` | Marketing | yes | “Do customers come to you by name, or do you win mostly on price and availability?” |
| 40 | `marketing_ownership` | Marketing | yes | “Who owns marketing in the business?” |
| 44 | `crm_use` | Operations & Systems | yes | “Do you use a CRM or similar system to track customers and deals, and does the team keep it current?” |
| 48 | `quality_tracking` | Operations & Systems | yes | “Do you track errors, rework, or customer complaints, and act on what you find?” |
| 50 | `capital_intensity` | Operations & Systems | yes | “How much do you have to spend on equipment and replacements just to keep revenue where it is?” |
| 58 | `key_employee_agreements` | People & Culture | yes | “Do your key employees have written agreements that protect the business, such as confidentiality, non-solicit, or retention terms?” |
| 60 | `change_of_control` | Legal & Risk | yes | “Do your largest customer, supplier, and lease contracts allow the business to be sold without the other party's consent?” |
| 63 | `tax_compliance` | Legal & Risk | yes | “Are your business tax returns filed on time, and do they match your financial statements?” |
| 67 | `growth_runway` | Growth & Exit Planning | yes | “Can you point to specific ways the business could grow over the next three years, and have you tested any of them?” |
| 78 | `real_estate` | — | no | “Which best describes the building or land the business operates from?” |
| 79 | `real_estate_value` | — | no | “Optional: roughly what is the property worth today, in dollars, before any mortgage?” |
| 80 | `rent_gap` | — | no | “Optional: how much more rent per year would the business pay if it rented the property from a stranger at market rate? If it pays nothing today, enter the full yearly rent.” |
| 81 | `hard_assets` | — | no | “Optional: roughly what are the equipment, vehicles and inventory worth today, in dollars?” |
| 82 | `business_debt` | — | no | “Optional: roughly how much does the business owe on loans, lines of credit and equipment financing, in dollars?” |
| 83 | `contact` | — | no | “Last step. Where can we reach you?” |

## 2. Questions on the page but not in the spec

| ref | Category | Question |
|---|---|---|
| `name` | — | “Last step. What's your name?” |
| `email` | — | “And the best email to send your results to?” |

## 3. Questions in both, with differences

Listed in the spec's order. A question with no differences is not listed.

### Q10 `backup_people` (Leadership & Dependency)

    - option 2: page “One person, informally, in a pinch” → spec “One person, in a pinch”

### Q11 `bench` (Leadership & Dependency)

    - option 3: page “One person who can make real decisions” → spec “One person who can make decisions”
    - option 4: page “A small team that can make real decisions” → spec “A small team that can make decisions”

### Q14 `outside_review` (Financial Health)

- **Question:** page “Are your financials reviewed by an outside party?” → spec “How often does someone outside the business, such as a CPA, an outside bookkeeper or an accountant doing a review or audit, look over your financials?”
    - option 5: page “Regularly, and audit-ready” → spec “Regularly, and the statements are reviewed or audited”

### Q22 `recurring_revenue` (Financial Health)

    - option 1: page “Under 10%” → spec “Under 20%”
    - option 2: page “10% to 25%” → spec “20% to 40%”
    - option 3: page “25% to 40%” → spec “40% to 60%”
    - option 4: page “40% to 70%” → spec “60% to 80%”
    - option 5: page “Over 70%” → spec “Over 80%”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said under 10% of revenue is recurring or under contract. This can lead to a very fragile business and make it challenging for succession as almost all revenue must be won again on a regular basis. This will also make succession challenging.” → spec “You said under 20% of revenue is recurring or under contract. This can lead to a very fragile business and make it challenging for succession as almost all revenue must be won again on a regular basis. This will also make succession challenging.”
    - option 2: page “You said 10% to 25% of revenue is recurring. This can lead to a very fragile business and make it challenging for succession as almost all revenue must be won again on a regular basis. This will also make succession challenging.” → spec “You said 20% to 40% of revenue is recurring. This can lead to a very fragile business and make it challenging for succession as almost all revenue must be won again on a regular basis. This will also make succession challenging.”
    - option 3: page “You said 25% to 40% of revenue is recurring. This helps by having some financial stability, but does not protect the business in the event of a business disruption,” → spec “You said 40% to 60% of revenue is recurring. This helps by having some financial stability, but does not protect the business in the event of a business disruption,”
    - option 4: page “You said 40% to 70% of revenue is recurring. This is a healthy level of your revenue to count on each month.” → spec “You said 60% to 80% of revenue is recurring. This is a healthy level of your revenue to count on each month.”
    - option 5: page “You said over 70% of revenue is recurring. This is industry leading in most cases and will have a positive impact on continued operations or any succession plan.” → spec “You said over 80% of revenue is recurring. This is industry leading in most cases and will have a positive impact on continued operations or any succession plan.”

### Q25 `lead_gen` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration

### Q26 `sales_process` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration
- **Not applicable:** spec adds a Not applicable answer (page has none)

### Q27 `pipeline_visibility` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 2: page “Rough visibility, nothing tracked formally” → spec “Rough idea, nothing tracked”

### Q28 `close_rate` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration
- **Not applicable:** spec adds a Not applicable answer (page has none)

### Q29 `concentration` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration

### Q30 `churn` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 2: page “Roughly, informally” → spec “Roughly, nothing written down”

### Q31 `revenue_per_client` (Sales & Customer Concentration)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Sales & Customer Concentration
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 2: page “Roughly, informally” → spec “Roughly, nothing written down”
    - option 5: page “Tracked, with a deliberate plan and a target” → spec “Tracked, with a plan and a target”

### Q38 `marketing_plan` (Marketing)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Marketing
- **Not applicable:** spec adds a Not applicable answer (page has none)
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said there's no marketing plan and no budget. Marketing becomes reactive, and what gets done depends on how busy the week is.” → spec “You said there's no marketing plan and no budget. Marketing gets done when there's time, so growth depends on how busy the week is.”
    - option 2: page “You said there's a budget of sorts but no written plan. Money without a plan tends to go to whatever comes up first.” → spec “You said there's a budget of sorts but no written plan. Money without a plan goes to whatever comes up first.”
    - option 3: page “You said there's a written plan but no set budget. A plan without funding rarely gets carried out.” → spec “You said there's a written plan but no set budget. A plan with no money behind it rarely gets done.”
    - option 4: page “You said there's a written plan and budget that are reviewed occasionally. A regular review keeps the plan tied to what the business needs.” → spec “You said there's a written plan and a budget that gets reviewed once in a while. It's in place, but loosely tied to results.”
    - option 5: page “You said there's a written plan and budget, reviewed at least quarterly and tied to revenue goals. This connects marketing directly to growth.” → spec “You said there's a written plan and budget, reviewed at least quarterly and tied to revenue goals. That ties marketing directly to growth, and anyone looking at the business can see it.”

### Q39 `marketing_consistency` (Marketing)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Marketing
    - option 1: page “There's no marketing, new business just shows up” → spec “No marketing. New business just shows up”
    - option 2: page “Occasional efforts, with no tracking” → spec “Now and then, nothing tracked”
    - option 3: page “Regular activity, but results aren't measured” → spec “Regular, but we don't measure results”
    - option 4: page “Regular activity, with results reviewed occasionally” → spec “Regular, and we look at results from time to time”
    - option 5: page “Planned, consistent activity with results measured against goals” → spec “Planned, regular, and measured against goals”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said there's no marketing and new business just shows up. This leaves growth to chance and makes revenue hard to forecast.” → spec “You said there's no marketing and new business just shows up. Growth is left to chance, and revenue you can't explain or repeat is hard to plan around or sell.”
    - option 2: page “You said marketing is occasional and untracked. Without consistency or measurement, it's hard to know what is working or to repeat it.” → spec “You said marketing is occasional and nothing is tracked. Without tracking you can't tell what works, so you can't scale it.”
    - option 3: page “You said marketing is regular but results aren't measured. Spending without measuring makes it hard to know which efforts to keep and which to cut.” → spec “You said marketing is regular but results aren't measured. That is spend with no way to know what to keep or cut.”
    - option 4: page “You said marketing is regular and results are reviewed occasionally. Reviewing on a set schedule against clear goals would turn that into a reliable growth engine.” → spec “You said marketing is regular and results get a look once in a while. It works, but without a set review it stays hard to count on.”
    - option 5: page “You said marketing is planned and measured against goals. This gives the business a predictable source of growth that doesn't depend on you.” → spec “You said marketing is planned and measured against goals. That gives the business a repeatable source of new customers that doesn't depend on you.”

### Q41 `online_referrals` (Marketing)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Marketing
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 1: page “They don't, we have little online presence and no referral effort” → spec “They don't. We have little online presence and no referral effort”
    - option 2: page “A basic website and a few reviews, and referrals happen on their own” → spec “A basic website and a few reviews. Referrals just happen”
    - option 3: page “A solid website and good reviews, but we don't actively ask for referrals” → spec “A good website and good reviews, but we don't ask for referrals”
    - option 4: page “A solid website, good reviews, and a referral effort that brings in steady leads” → spec “A good website, good reviews, and we ask for referrals and get steady leads from them”
    - option 5: page “A strong online presence and a referral program that produce a meaningful share of new business, tracked by source” → spec “Our online presence and referrals bring in a big share of new business, and we track where each lead came from”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said your website, reviews, and referrals don't bring in business. Customers often check these first, and a weak presence costs you leads you never see.” → spec “You said your website, reviews and referrals don't bring in business. Customers check these before they call, and leads are being lost that you never see.”
    - option 2: page “You said you have a basic website and a few reviews, with referrals happening on their own. Leaving referrals to chance means growth depends on luck.” → spec “You said you have a basic website and a few reviews, and referrals just happen. Growth that depends on luck is hard to forecast.”
    - option 3: page “You said you have a solid website and good reviews but don't ask for referrals. Asking is usually the cheapest source of new customers.” → spec “You said you have a good website and good reviews but don't ask for referrals. Asking is usually the cheapest way to get new customers, and it's being left on the table.”
    - option 4: page “You said your website, reviews, and referral effort bring in steady leads. Tracking where each customer came from shows what to do more of.” → spec “You said your website, reviews and referrals bring in steady leads. That's a solid base. What's missing is knowing which source brings the best customers.”
    - option 5: page “You said a strong online presence and referral program produce a meaningful share of new business, tracked by source. This is a durable advantage that doesn't rely on the owner.” → spec “You said your online presence and referrals bring in a big share of new business and you track the source. That doesn't depend on you, and it's worth more to any buyer or successor.”

### Q42 `acquisition_cost` (Marketing)

- **Category:** page Sales, Marketing, & Customer Concentration → spec Marketing
- **Not applicable:** spec adds a Not applicable answer (page has none)
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said you have no idea what it costs to win a customer. Without that number, it's hard to tell whether growth is profitable.” → spec “You said you have no idea what it costs to win a customer. Without that number you can't tell whether growth is making money.”
    - option 2: page “You said you know roughly what you spend on marketing but not per customer. Spend without a per-customer cost can hide efforts that lose money.” → spec “You said you know total marketing spend but not the cost per customer. Spend with no cost per customer can hide channels that lose money.”
    - option 3: page “You said you could estimate it but don't track it. An estimate that isn't tracked can't show whether the cost is rising or falling.” → spec “You said you could estimate it but don't track it. An estimate won't show whether the cost is rising.”
    - option 4: page “You said you track it but don't use it to guide spending. Putting that number to work in budget decisions is where it starts to pay off.” → spec “You said you track it but don't use it to guide spending. The number is there, but it isn't steering the money.”
    - option 5: page “You said you track the cost by channel and use it to decide where to spend. This is how businesses grow without wasting marketing dollars.” → spec “You said you track the cost by channel and use it to decide where to spend. That is how marketing scales without wasting money.”

### Q43 `tech_systems` (Operations & Systems)

    - option 4: page “Modern, mostly integrated” → spec “Current and mostly connected”
    - option 5: page “Fully integrated and built to scale” → spec “Fully connected, and it can handle growth”

### Q45 `ai_use` (Operations & Systems)

    - option 3: page “Some tools are in use, but there's no real plan” → spec “Some tools are in use, but there's no plan”
    - option 4: page “Used in specific workflows, with some guidelines” → spec “Used in a few specific workflows, with some ground rules”
    - option 5: page “Used deliberately across the business, with a plan and guidelines” → spec “Used across the business, with a plan and ground rules”

### Q51 `supply_chain` (Operations & Systems)

    - option 2: page “Highly concentrated, with an informal backup” → spec “Highly concentrated, with a loose backup”

### Q53 `turnover` (People & Culture)

- **Not applicable:** spec adds a Not applicable answer (page has none)

### Q54 `key_person_disruption` (People & Culture)

- **Not applicable:** spec adds a Not applicable answer (page has none)

### Q55 `role_clarity` (People & Culture)

- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 2: page “A few roles have informal expectations” → spec “A few roles have an understood job, nothing written”
    - option 3: page “Some roles are defined, others are not” → spec “Some roles are written down, others are not”
    - option 4: page “Most roles have written responsibilities and expectations” → spec “Most roles are written down, with what is expected”
    - option 5: page “Every role has written responsibilities, goals, and a regular review” → spec “Every role is written down, with goals and a regular review”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said roles and expectations aren't written down. People are guessing at what is expected of them, and the business depends on you to settle every question.” → spec “You said roles and expectations aren't written down. People are guessing at what's expected, and every question lands on you.”
    - option 2: page “You said only a few roles have informal expectations. This leaves accountability unclear and makes it hard to hold people to a standard.” → spec “You said only a few roles have clear expectations, and none are written. You can't hold people to a standard that isn't defined.”
    - option 3: page “You said some roles are defined and others are not. Gaps in role clarity tend to show up as dropped tasks and work that lands back on you.” → spec “You said some roles are defined and others aren't. The gaps show up as dropped tasks and work that lands back on you.”
    - option 4: page “You said most roles have written responsibilities and expectations. Closing the remaining gaps makes the team easier to grow and easier to hand over.” → spec “You said most roles have written responsibilities and expectations. The few that don't are where work still falls through.”
    - option 5: page “You said every role has written responsibilities, goals, and a regular review. This is a strong base for a team that runs without you in every conversation.” → spec “You said every role has written responsibilities, goals and a regular review. That lets the team run without you in every conversation.”

### Q56 `onboarding` (People & Culture)

- **Question:** page “How structured is training and onboarding for new hires?” → spec “How do you train and onboard new hires?”
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 1: page “No process, people learn by watching” → spec “No process. People learn by watching”
    - option 2: page “Informal, depends on who has time” → spec “Depends on who has time”
    - option 3: page “A few documented steps, applied inconsistently” → spec “A few written steps, but they are not used consistently”
    - option 4: page “A documented plan that most new hires follow” → spec “A written plan that most new hires go through”
    - option 5: page “A structured plan with check-ins and measured results” → spec “A written plan with check-ins, and we measure how it is working”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said new hires learn by watching, with no process. This makes ramp-up slow and puts quality at the mercy of whoever happens to train them.” → spec “You said new hires learn by watching, with no process. Ramp-up is slow and quality depends on whoever trains them.”
    - option 2: page “You said onboarding is informal and depends on who has time. Results vary from hire to hire, and your best people lose time to ad hoc training.” → spec “You said onboarding depends on who has time. Results vary from hire to hire and your best people lose hours training.”
    - option 3: page “You said a few steps are documented but applied inconsistently. A process that is only sometimes followed leaves the same gaps as having none.” → spec “You said a few steps are written down but not used consistently. A process that's only sometimes followed leaves the same gaps as having none.”
    - option 4: page “You said there is a documented plan that most new hires follow. This is a good foundation that gets stronger with check-ins and a way to measure results.” → spec “You said there's a written plan most new hires go through. Without check-ins or measures, you can't see how fast people get productive.”
    - option 5: page “You said onboarding is structured, with check-ins and measured results. This protects quality as the team grows and reduces dependence on any one trainer.” → spec “You said onboarding has a written plan, check-ins and measured results. That protects quality as you grow and cuts reliance on any one trainer.”

### Q57 `incentive_alignment` (People & Culture)

- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 3: page “A couple of key people have informal profit-sharing” → spec “A couple of key people share in profits, with nothing in writing”
    - option 4: page “A formal incentive plan for key roles” → spec “A written incentive plan for key roles”
    - option 5: page “Real equity or long-term incentive for key leaders” → spec “Equity or a long-term bonus for key leaders”

### Q59 `contracts` (Legal & Risk)

    - option 1: page “Mostly informal” → spec “Mostly verbal”

### Q61 `ip_ownership` (Legal & Risk)

- **Question:** page “Are the business's key intangibles, trademarks, formulas, client lists, software, licenses, actually owned by the business and documented, or informally tied to you personally?” → spec “Are the business's key intangibles, trademarks, formulas, client lists, software, licenses, actually owned by the business and documented, or tied to you personally?”
- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 1: page “Informally tied to me personally” → spec “Tied to me personally, nothing in writing”
    - option 2: page “Mostly informal, a couple of things documented” → spec “Mostly not in writing, a couple of things are”
    - option 3: page “Some formal, most still informal” → spec “Some are in writing, most aren't”
    - option 4: page “Mostly formal and owned by the business” → spec “Most are in writing and owned by the business”
    - option 5: page “Fully formal, documented, and owned by the business” → spec “All in writing and owned by the business”
- **Multi-owner question:** page “Are the business's key intangibles, trademarks, formulas, client lists, software, licenses, actually owned by the business and documented, or informally tied to the owners personally?” → spec “Are the business's key intangibles, trademarks, formulas, client lists, software, licenses, actually owned by the business and documented, or tied to the owners personally?”
    - multi-owner option 1: page “Informally tied to the owners personally” → spec “Tied to the owners personally, nothing in writing”

### Q62 `compliance` (Legal & Risk)

    - option 5: page “None, and we've actively verified” → spec “None, and we've checked”

### Q64 `insurance` (Legal & Risk)

- **Question:** page “Is your insurance coverage reviewed regularly against the real risks of the business?” → spec “Do you review your insurance coverage regularly against the risks the business faces?”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said you are not sure what insurance coverage the business has. An uncovered loss can threaten the business and any future sale.” → spec “You said you're not sure what insurance the business has. An uncovered loss can sink the business or a future transition.”
    - option 2: page “You said coverage is basic and rarely reviewed. Risks change as the business grows, and gaps are usually found after a claim.” → spec “You said coverage is basic and rarely reviewed. Risks change as the business grows, and the gaps usually show up after a claim.”
    - option 3: page “You said coverage is in place but has not been reviewed in over three years. Coverage that no longer matches the business can leave real exposure.” → spec “You said coverage is in place but hasn't been reviewed in over three years. It may no longer fit the business.”
    - option 4: page “You said coverage is reviewed every one to three years with an advisor. Moving to an annual review keeps pace with changes in the business.” → spec “You said coverage is reviewed every one to three years with an advisor. Risks can move faster than that.”
    - option 5: page “You said coverage is reviewed at least annually with an advisor and includes liability, cyber, and key-person protection. This reduces risk to the business and is what a buyer or lender expects to see.” → spec “You said coverage is reviewed every year with an advisor and includes liability, cyber and key-person. That lowers risk, and a buyer, successor or lender will expect it.”

### Q65 `corporate_records` (Legal & Risk)

    - option 3: page “Mostly current, but scattered across places” → spec “Mostly current, but spread around”
    - option 4: page “Current and kept in one organized place” → spec “Current and kept in one place”
    - option 5: page “Current, organized, and reviewed with an attorney or CPA each year” → spec “Current, in one place, and reviewed with an attorney or CPA each year”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said you are not sure where ownership records, licenses, and filings are. This creates avoidable delays and risk in any financing, sale, or transition.” → spec “You said you're not sure where ownership records, licenses and filings are. That slows down financing, a sale or a handoff, and costs you time even if none of those are planned.”
    - option 2: page “You said some records exist but many are out of date. Out-of-date filings and licenses can cause problems at the moment you need them most.” → spec “You said some records exist but many are out of date. Old filings and licenses cause problems when you need them most.”
    - option 3: page “You said records are mostly current but scattered. Pulling them into one place is a quick win that saves time in any transaction.” → spec “You said records are mostly current but spread around. That costs time on any deal, loan or handoff.”
    - option 4: page “You said records are current and kept in one organized place. This is a solid base, and a yearly review with an attorney or CPA keeps it that way.” → spec “You said records are current and in one place. The open question is whether anyone outside the business has checked them.”
    - option 5: page “You said records are current, organized, and reviewed with an attorney or CPA each year. This puts the business in a strong position for diligence.” → spec “You said records are current, in one place and reviewed with an attorney or CPA every year. A buyer, lender or successor will find what they need without a fight.”

### Q68 `advisory_team` (Growth & Exit Planning)

    - option 5: page “A coordinated advisory team that knows my goals and meets with me at least once a year” → spec “Advisors who know my goals, work together, and meet with me at least once a year”
- **Priority lines:** 5 of 5 differ
    - option 1: page “You said you only call an advisor when something breaks. Problems that could have been avoided with planning end up costing more.” → spec “You said you only call an advisor when something breaks. Problems that planning would have caught end up costing more.”
    - option 2: page “You said you have a CPA for taxes and nothing beyond that. Tax filing looks backward, and planning for growth or a transition needs a wider view.” → spec “You said you have a CPA for taxes and nothing beyond that. Taxes look backward. Planning for growth, a handoff or a sale takes a wider team.”
    - option 3: page “You said you have advisors who don't know your goals for the business. Advice is more useful and better coordinated when your advisors know where you are headed.” → spec “You said you have advisors who don't know your goals for the business. Advice without your goals behind it is generic.”
    - option 4: page “You said your advisors know your goals and you talk occasionally. A regular schedule keeps the advice current as the business changes.” → spec “You said your advisors know your goals and you talk occasionally. Occasional conversations don't keep pace with a changing business.”
    - option 5: page “You said you have a coordinated advisory team that knows your goals and meets with you at least once a year. This is a real advantage in any growth or transition plan.” → spec “You said your advisors know your goals, work together and meet with you at least once a year. That is an advantage in any growth, transition or sale.”
    - multi-owner option 5: page “A coordinated advisory team that knows our goals and meets with us at least once a year” → spec “Advisors who know our goals, work together, and meet with us at least once a year”

### Q69 `owner_goals` (Growth & Exit Planning)

- **Priority lines:** 5 of 5 differ
    - option 1: page “You said you haven't thought about what the business needs to provide for you when you step back. Without a target, it is hard to know what to build toward or when you are ready.” → spec “You said you haven't thought about what the business needs to provide for you when you step back. Without a target you can't tell what to build or when you're ready.”
    - option 2: page “You said you have a general idea but no numbers. A number turns a hope into something the business can be planned around.” → spec “You said you have a general idea but no numbers. Without a number, it's a hope and not a plan.”
    - option 3: page “You said you have a rough number that hasn't been tested. Checking it against your real finances shows whether the plan holds up.” → spec “You said you have a rough number you haven't tested. Until it's checked against your finances, you don't know if it holds up.”
    - option 4: page “You said you have a specific number reviewed with a financial advisor. This gives the business a clear target to build toward.” → spec “You said you have a specific number reviewed with a financial advisor. That gives the business a clear target.”
    - option 5: page “You said you have a specific number and a written plan you review each year. This clarity makes every other decision about the business easier.” → spec “You said you have a specific number and a written plan you review each year. That makes every other decision about the business easier.”

### Q70 `continuity_plan` (Growth & Exit Planning)

- **Not applicable:** spec adds a Not applicable answer (page has none)
    - option 3: page “An informal idea” → spec “A rough idea”

### Q71 `sale_readiness_docs` (Growth & Exit Planning)

    - option 5: page “A complete, buyer-ready set” → spec “A complete set, ready to hand over”

Unchanged in every field compared: `owners`, `industry`, `model`, `revenue_range`, `two_week`, `hours`, `workflows`, `financial_speed`, `cash_forecast`, `margin_trend`, `pricing_review`, `revenue_trend`, `kpis`, `process_consistency`, `capacity`, `client_length`, `strategic_plan`, `exit_intent`, `successor_dev`, `valued_recently`, `ebitda`, `earnings_type`, `revenue_actual`.

## 4. Order

The shared questions appear in a different order:

| Position | Page | Spec |
|---|---|---|
| 6 | `workflows` | `hours` |
| 7 | `bench` | `backup_people` |
| 8 | `backup_people` | `bench` |
| 9 | `hours` | `workflows` |
| 12 | `margin_trend` | `cash_forecast` |
| 13 | `recurring_revenue` | `margin_trend` |
| 14 | `revenue_trend` | `pricing_review` |
| 15 | `cash_forecast` | `revenue_trend` |
| 16 | `pricing_review` | `recurring_revenue` |
| 17 | `concentration` | `lead_gen` |
| 18 | `lead_gen` | `sales_process` |
| 19 | `churn` | `pipeline_visibility` |
| 20 | `pipeline_visibility` | `close_rate` |
| 21 | `sales_process` | `concentration` |
| 22 | `close_rate` | `churn` |
| 24 | `marketing_consistency` | `marketing_plan` |
| 25 | `acquisition_cost` | `marketing_consistency` |
| 26 | `marketing_plan` | `online_referrals` |
| 27 | `online_referrals` | `acquisition_cost` |
| 29 | `capacity` | `ai_use` |
| 30 | `process_consistency` | `kpis` |
| 31 | `kpis` | `process_consistency` |
| 32 | `ai_use` | `capacity` |
| 37 | `incentive_alignment` | `role_clarity` |
| 38 | `role_clarity` | `onboarding` |
| 39 | `onboarding` | `incentive_alignment` |
| 41 | `compliance` | `ip_ownership` |
| 42 | `ip_ownership` | `compliance` |
| 46 | `continuity_plan` | `advisory_team` |
| 47 | `sale_readiness_docs` | `owner_goals` |
| 48 | `advisory_team` | `continuity_plan` |
| 49 | `owner_goals` | `sale_readiness_docs` |

## 5. Scoring setup (content.json)

### Categories and weights

| Category | Page weight | Spec weight |
|---|---|---|
| Leadership & Dependency | 17.5 | 17.5 |
| Financial Health | 17.5 | 17.5 |
| Sales, Marketing, & Customer Concentration | 15 | — |
| Operations & Systems | 15 | 15 |
| People & Culture | 15 | 15 |
| Legal & Risk | 5 | 5 |
| Growth & Exit Planning | 15 | 15 |
| Sales & Customer Concentration | — | 8 |
| Marketing | — | 7 |

The page scores 7 categories with Sales and Marketing combined at 15; the spec splits them into Sales & Customer Concentration (8) and Marketing (7).

### Growth × Capacity axes

- Page: by category. Growth = Sales, Marketing, & Customer Concentration, Growth & Exit Planning; Capacity = Leadership & Dependency, Financial Health, Operations & Systems, People & Culture, Legal & Risk.
- Spec: by question, each tagged growth, capacity, both or none (20 / 32 / 7 / 1 of the 60 scored).

### Tiers

| Tier | Page name | Spec name | Description changed |
|---|---|---|---|
| 1 | Owner-Dependent | Foundation Needed | yes |
| 2 | Stretched Thin | Early Groundwork | yes |
| 3 | Putting Out Fires | Big Gaps | yes |
| 4 | Finding Footing | Taking Shape | yes |
| 5 | Building Structure | Building Structure | yes |
| 6 | Gaining Traction | Gaining Traction | yes |
| 7 | Running Smoother | Running Smoother | yes |
| 8 | Well Built | Well Built | yes |
| 9 | Nearly Ready | Nearly Ready | yes |
| 10 | Exit Ready | Exit Ready | yes |

- Tier 1: page “The business runs through you. Almost every decision, relationship, and process depends on you being there, which is the biggest thing standing between you and a strong sale or a smooth handoff to family.” → spec “Most of what makes a business run without you isn't in place yet. That's common for owner-run businesses, and it's where the most can be gained.”
- Tier 2: page “Some structure exists, but you are still the answer to most questions. The business strains whenever you step away.” → spec “A few things are in place, but most areas need work before the business can run without you or a buyer or successor would be comfortable. You need a plan and an order of attack.”
- Tier 3: page “Much of your time goes to urgent problems. A few areas are solid, but the gaps keep pulling you back into the day-to-day.” → spec “Several areas have gaps that cost you time and money now, and that a buyer would use to push the price down. Fix the biggest ones first and the picture changes fast.”
- Tier 4: page “Real pieces are in place and you can see what comes next. Progress is easy to lose without a plan and a regular rhythm.” → spec “Some pieces are in place and the next moves are clear. Without a plan and a regular review, progress stalls.”
- Tier 5: page “The business is organized in several important areas. The work now is closing the gaps that still route back to you.” → spec “Several important areas are in order. The work now is closing the gaps in the rest.”
- Tier 6: page “More of the business runs on process and people than on you. The remaining weak spots are specific and fixable.” → spec “More of the business runs on process and people than on you. What's left is specific and fixable.”
- Tier 7: page “The business holds together for stretches without you. The focus shifts from fixing problems to strengthening what works.” → spec “Most areas hold up. Shift from fixing problems to building on what works.”
- Tier 8: page “This is a well-run business with strong systems and a capable team. A few targeted improvements would make it hard to fault.” → spec “This business is run well, with good systems and a capable team. A few targeted fixes and there's little left to negotiate over or worry about.”
- Tier 9: page “The business is close to what a buyer or successor wants to see. The last gaps are usually documentation and consistency.” → spec “The business is close to what a buyer or successor wants to see. The last gaps are usually paperwork and consistency. Close them and you have options.”
- Tier 10: page “This is a business that can largely run without you in the room. That's rare, and it's worth protecting, whether or not a transition is close.” → spec “The business scores well in every area that matters. That's rare. Protect it whether or not a sale or transition is close.”

### Growth × Capacity zone text

- Leverage: same
- Burnout: same
- Stagnant: same
- Danger: same

### Next steps by goal (exit intent)

- Sell to a third party in the next one to three years: page “Since a sale is the goal, the categories below map fairly directly to what a buyer's diligence team will test first.” → spec “A sale is the goal, so the categories below map directly to what a buyer's diligence team will test first. Every gap is leverage for them at the negotiating table.”
- Pass the business to family or an internal successor: page “Readiness doesn't mean you're selling. Passing the business to family or an internal successor takes the same groundwork, a business that can run without you, with clean numbers and a real leadership team, just handed to someone you've chosen instead of a stranger.” → spec “Readiness doesn't mean you're selling. Passing the business to family or an internal successor takes the same groundwork: a business that runs without you, clean numbers and a leadership team that can carry it. The only difference is you pick who gets it.”
- Keep running it indefinitely, just want it running better: page “Even with no transition planned, this work pays off now: fewer decisions that only you can make, cleaner numbers, and a business that's simpler and more profitable to run today.” → spec “Even with no transition planned, this work pays off now. Fewer decisions run through you, the numbers get cleaner, and the business gets simpler and more profitable to run.”
- Not sure yet: page “Whether this ends in a sale, a family handoff, or nothing at all, the work below is the same. It's worth doing regardless of which way you land.” → spec “Whether this ends in a sale, a family handoff, or nothing at all, the work below is the same. It pays off whichever way you go.”

### Industries

| Industry | Page adjustment | Spec adjustment | Note changed |
|---|---|---|---|
| Professional services & consulting | 0.05 | 0.05 | yes |
| Healthcare & wellness | 0.15 | 0.15 | yes |
| Manufacturing & industrial | 0 | 0 | yes |
| Retail & e-commerce | -0.15 | -0.15 | yes |
| Food, beverage & distribution | -0.2 | -0.2 | yes |
| Construction & trades | -0.05 | -0.05 | yes |
| Technology & software | 0.2 | 0.2 | yes |
| Other | 0 | 0 | no |

- Professional services & consulting: page “In professional services, buyers pay closest attention to whether client relationships live with the firm or with one person.” → spec “In professional services, the first question is whether the client relationships belong to the firm or to one person.”
- Healthcare & wellness: page “In healthcare and wellness, buyers weigh compliance, licensure, and provider dependency heavily, on top of the usual financial picture.” → spec “In healthcare and wellness, compliance, licensure, and how much depends on individual providers matter as much as the financials.”
- Manufacturing & industrial: page “In manufacturing, equipment condition, supply chain concentration, and documented processes carry particular weight.” → spec “In manufacturing, equipment condition, supply chain concentration, and documented processes carry the most weight.”
- Retail & e-commerce: page “In retail and e-commerce, customer acquisition cost, repeat-purchase rate, and supplier concentration are usually the first things scrutinized.” → spec “In retail and e-commerce, it comes down to customer acquisition cost, repeat-purchase rate, and supplier concentration.”
- Food, beverage & distribution: page “In food, beverage, and distribution, margin stability and key account concentration tend to drive the conversation.” → spec “In food, beverage, and distribution, margin stability and key account concentration drive the conversation.”
- Construction & trades: page “In construction and trades, backlog quality, licensing, and key-person relationships with GCs or clients are usually front and center.” → spec “In construction and trades, backlog quality, licensing, and who owns the relationships with GCs and clients decide how steady the business is.”
- Technology & software: page “In technology, recurring revenue quality and how much of the codebase or client relationships live with one founder matter most.” → spec “In technology, the quality of recurring revenue and how much of the code and client base sits with one founder matter most.”

### Headings and email

- Priorities heading: page “Your top {N} priorities” (N = number shown) → spec “Your top 3 priorities”
- Second heading: same (“Where there's still room to tighten”)
- Contact step: page asks name and email as two separate questions; spec has one contact step (“Last step. Where can we reach you?”) with name, company, phone and email, all required
- Contact note: page “We only use this to send your results and follow up about them.” → spec “All four are required to see your results. A True Heartland advisor may follow up by phone or email about them.”
- Email button: page “Email me & True Heartland these results” → spec “Email my results to True Heartland”
- Email: page opens the visitor's own mail app (mailto) with the results in the body; spec sends the results from the server, with subject “Heartland Readiness results: {name}”

