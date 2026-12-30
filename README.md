# BriefReady — Quote-Verified Project Brief Review

> **Clarify scope before you build.** Turn messy client chat or email requests into a quote-verified, editable project brief—separating confirmed facts from unclear wording and missing decisions without ever inventing assumptions.

**Event:** HackTheFuture Hackathon (We Code Coders) — Round 2: The Build  
**Team:** Team Altai | **Participant & Team Leader:** Priyanshu Soni (Solo)  
**Stack:** React 18 · TypeScript · Vite · Tailwind CSS v4 · Vitest  
**Live Demo:** _[Deploy this folder on Vercel / Netlify — zero login required]_

---

## 1. The Problem & Why Generic AI Wrappers Fail

Freelancers, small agencies, and student dev teams usually receive project requests via WhatsApp, Slack, or brief emails—not structured requirement specs. Messages like *"Build a modern website quickly"* omit page counts, exact features, content ownership, deadlines, and acceptance criteria.

* **Manual guesswork causes disputes:** Unverified assumptions lead to unpaid revisions, scope creep, and missed expectations.
* **Generic LLM summarizers hallucinate scope:** Standard chatbots try to sound helpful by silently filling in plausible pages, timelines, and deliverables the client never agreed to.
* **BriefReady enforces a strict Quote-or-Drop rule:** Every `Confirmed` and `Unclear` point must match a verbatim `[start, end]` character span inside the pasted message. Any unsettled decision stays strictly locked to **`To be confirmed`**.

---

## 2. Walkthrough (The Bakery DM Preset)

**Input pasted on the left clipboard:**
> `"Hi, please make a modern website for my bakery ASAP. I need a menu page, photo gallery, and a WhatsApp order button."`

**Output produced locally on the right Specification Ledger:**
* **Confirmed Scope (verified verbatim):** `Menu page` (`[chars 62–71]`), `Photo gallery` (`[chars 73–86]`), `WhatsApp order button` (`[chars 94–115]`)
* **Flagged Ambiguity:** `"modern"` (subjective style — needs reference links), `"ASAP"` (undefined deadline — needs exact date)
* **Unsettled Decisions (locked to `To be confirmed`):** Content & Photo Assets, Domain & Hosting Setup, Total Page Count, Budget & Commercial Terms, Definition of Done
* **Prioritized Client Questions (ready to copy for WhatsApp/Email):**
  1. `[P0]` What exact date do you need the project live ("ASAP" is open-ended)?
  2. `[P0]` Will you provide all text copy, photos, and logo assets, or should we create them?
  3. `[P1]` Could you share 2–3 reference sites showing the exact visual style you have in mind?

---

## 3. System Architecture (4-Stage Client-Side Pipeline)

```text
[1. UI Workspace]        [2. Local Parser]         [3. Quote Gate]          [4. Ledger & Export]
Raw Client Intake   ---> Deterministic Lexicon ---> Exact Substring     ---> Audit Ledger / TBC Brief
(Clipboard Sheet)        + Clause Extractor         slice(s,e) === q         Checklist / P0–P2 Copy
```

### The Quote-or-Drop Invariant (`src/engine/quoteGate.ts`)
Every candidate emitted by `src/engine/parser.ts` must pass `verifySpan(rawText, span)`:
```ts
export function verifySpan(rawText: string, span: SourceSpan): boolean {
  if (
    !Number.isInteger(span.start) ||
    !Number.isInteger(span.end) ||
    span.start < 0 ||
    span.end > rawText.length ||
    span.start >= span.end ||
    span.quote.length === 0
  ) {
    return false;
  }
  return rawText.slice(span.start, span.end) === span.quote;
}
```
If a quote cannot be verified verbatim against `rawText`, it is dropped before reaching the UI.

---

## 4. Completed Round 2 Features

* **Split-Screen Studio Workspace:** Graph-paper Raw Client Intake clipboard paired with a die-cut Manila Folder Specification Ledger.
* **Deterministic Local Scope Linter:** Extracts deliverables, features, technical/scope constraints (e.g., "no WordPress", "mobile-only"), dates, budgets, page counts, role responsibilities (e.g., "developer handles SEO"), content ownership, hosting, and acceptance criteria with zero external API keys.
* **Bidirectional Quote Sync:** Clicking any confirmed or unclear ledger row scrolls to and highlights the exact quoted phrase on the left clipboard (and vice versa).
* **Inline-Editable Brief & Deliverables Checklist:** Pre-populates only confirmed facts, keeps unsettled slots locked to `To be confirmed`, dynamically updates the Brief Readiness Ruler and ink stamp as you edit, and supports adding/editing checklist items.
* **Prioritized Client Questions (`P0` / `P1` / `P2`) & Multi-Format Export:** Edit/toggle questions and copy formatted WhatsApp/Email replies, Markdown briefs, plain text, or `.md` / `.json` downloads.
* **3 Built-In Judge Presets:** One-click switching between `Bakery WhatsApp DM`, `E-Commerce App Email`, and `Detailed Clinic Spec`.

---

## 5. Three Major Improvements Planned for Round 3

1. **Closed-Loop Client Reply Diffing & Readiness Tracking:** Paste a client's follow-up WhatsApp/email reply to automatically transition resolved `To be confirmed` slots into `Confirmed [Reply #1]` with tracked source citations (`sourceId` is already reserved in `SourceSpan`).
2. **Cross-Requirement Contradiction & Scope-Trap Engine:** Detect conflicting expectations inside the same request (e.g., *"simple static site"* combined with *"user login & payments"*, or hard launch dates paired with *"photos will be sent later"*).
3. **Project-Type Completeness Profiles & Sign-Off PDF Export:** Switchable missing-decision schemas tailored to Website, Mobile App, E-Commerce, and UI/UX projects, plus a printable client sign-off PDF brief.

---

## 6. Privacy, Security & Testing

* **100% Client-Side Execution:** Client chats and emails never leave the user's browser; drafts persist only in local `localStorage`.
* **XSS-Safe Rendering:** Pasted input is rendered exclusively through escaped React text nodes (`src/components/SourcePane.tsx`) with zero `dangerouslySetInnerHTML`.
* **Automated Unit Tests (`Vitest`):** `src/__tests__/quoteGate.test.ts` and `src/__tests__/parser.test.ts` verify exact substring integrity, fabricated-quote rejection, novel clause extraction, empty inputs, and XSS payload safety.

---

## 7. Quick Start (Local & Vercel Deploy)

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check and build production bundle
```

To deploy on **Vercel** or **Netlify**: push this folder to a public GitHub repository and import it—build command is `npm run build`, output directory is `dist`, and **zero environment variables are required**.

---

## 8. Contributor Statement & Disclosures

* **Sole Contributor:** Priyanshu Soni (Team Altai) — architecture, deterministic parser, Quote Gate, UI workspace, unit tests, and documentation.
* **Open-Source Libraries:** React, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Vitest.
* **AI Tool Disclosure:** AI coding and planning assistance (Gemini) was used during architecture planning, UI prototyping, and initial code scaffolding; all requirements logic, rule sets, and deliverables were reviewed, structured, and integrated for this submission.
