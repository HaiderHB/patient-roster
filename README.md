# Patient roster

A small web app for a therapy practice to enter and view patients: name, date of
birth, status (Inquiry, Onboarding, Active, Churned) and address. All data is
fictional.

**Live:** https://patient-roster-hb.web.app

![The roster, filtered by status](docs/screenshots/roster.png)

| Adding a patient | A patient's page |
|---|---|
| ![The add patient form](docs/screenshots/form.png) | ![A patient page with status history](docs/screenshots/patient.png) |

## Run it

```bash
npm install
npm run dev:memory   # no setup: in-memory store with 40 fictional patients
```

Open http://localhost:5173.

```bash
npm run dev             # the same, on the Firestore emulator (Firebase CLI + a recent JDK)
npm test                # 71 tests
npm run test:firestore  # repository tests against the Firestore emulator
```

## What it does

- **Roster.** Every patient with age, status, days in that status and city.
  Filter by status, search by name.
- **Add and edit.** One form with every field visible. An inquiry can be saved
  with just a name.
- **Status in one click.** Change it from the roster or the patient page. Every
  change is recorded.
- **Patient page.** The record and its status history.

## Decisions, and why

The brief is deliberately short, so I looked at how ABA practices take in
patients and what people say about the software they use today. Sources are
numbered at the end.

| Decision | Why |
|---|---|
| **Status is the organising idea.** The filter is a card per stage, in the order a family moves through them, with a count and the longest wait. Rows show days in the current status, and Inquiry and Onboarding list the longest-waiting first. | The question a practice keeps asking is where each family stands. Intake is where families are lost, and many practices track it in a spreadsheet or from memory [1][2]. |
| **An inquiry needs only a name. Active needs a complete record.** Rows that are still incomplete say what is missing. | First contact is a phone call, an email or a web form [3][4], and rarely includes a date of birth and a full address. Requiring everything up front sends the provider back to a notebook. |
| **Date of birth is typed, and the age appears as you type.** | Scrolling a calendar back seven years is slow, and reviewers of existing ABA tools ask to type dates instead [5]. The age makes a wrong year obvious. |
| **"Legal name, as written on the insurance card." Nothing typed is reformatted.** | Insurers reject claims when the name or date of birth differs from their records [6][7]. In one 2026 survey, 43% of providers tied at least 5% of their denials to intake data [8]. |
| **One form, every field visible. Status changes without opening it.** | Reviewers describe setup steps that are easy to miss [9] and one change repeated across several screens [5]. |
| **Age and city on every row.** | Two families can share a surname (the demo has two Nguyens). One reviewer of an existing tool misses having anything to tell clients apart [10]. |
| **Date of birth is stored as `YYYY-MM-DD` text, ZIP as text.** | A birthday is a calendar date, not a moment: a timestamp shifts it by a day across time zones. ZIP codes in New Jersey and New England start with 0. |
| **No delete.** | A health record is closed, not erased. Churned is the way out. |
| **Edits send only the changed fields, applied in a transaction.** | Two people editing different fields of one patient both keep their change, with no locks or version numbers. |
| **The roster is sent whole and filtered in the browser.** | A practice has tens to a few hundred patients (a large Finni practice cites 150+ active learners [11]), and Firestore has no substring search. Past a few thousand I would filter by status on the server, page with a cursor, and store a normalised name for prefix search. |
| **Patient names stay out of URLs, caches and logs.** The search text is not in the address bar, API responses are `no-store`, and request bodies are never logged. | URLs end up in browser history and server logs. |
| **The browser never talks to Firestore.** Security rules deny everything; all access goes through the API. | The brief asks for frontend, API, database. It also keeps the rules in one place. |
| **React, TypeScript, Node and Firestore on Firebase.** | It is the stack in the job description. |
| **Ant Design, an orange primary, a top bar and an icon rail.** | The look follows Finni's Mission Control as shown on the providers page [11], so the app reads as part of the tools a provider already uses. Those screenshots show what look like Ant Design components, so I used that library instead of styling my own. Status tags, field labels, placeholders and error text are darker than Ant Design's presets, so they meet the WCAG AA contrast ratio. White text on the orange does not (2.9:1): I kept the brand colour, and would settle that with a designer. |

## Where patients come from

New patients arrive one family at a time: referrals from pediatricians,
diagnosticians and schools by fax, text or email [4][12], or the family calling
or filling in a web form [3]. At Finni, families start with Finni's own intake
form [13].

That shaped what I built and what I left out:

- **Web forms** should need no typing. A form would post to the same
  `POST /api/patients` and land as an Inquiry. Not built, but the endpoint is ready for it.
- **Quick add from pasted text** (an LLM reads a call note or email into the
  form, and the provider checks it before saving). Considered and left out: real
  patient text could only go to a model provider under a BAA, and the brief is
  about the basics.
- **Document upload.** Referral documents arrive after the record exists, and
  what matters in them (diagnosis, insurance) is outside these four fields.
- **CSV import.** A list of patients only appears when a practice moves from
  another system. It is the first thing I would add next.

## Assumptions I would confirm with a provider

- Any status can move to any other, for example Churned back to Active for a
  returning family.
- Only Active requires a complete record.
- US addresses only: the 50 states and DC.
- One practice, where everyone sees every patient.
- The app shows how long a family has waited but sets no "too long" threshold.
  That number belongs to the practice.

## Left out, and what would bring it in

| Left out | When it becomes necessary |
|---|---|
| Login, roles, separate practices | Before any real patient data. A practice id on every record, checked in the API. |
| Audit log of who viewed and changed what | The same moment: it is required for real health data. |
| Duplicate detection | Once two people add patients. It should warn, not block: twins share a surname, birthday and address. |
| Browser end-to-end tests | Before a second person works on the UI. Today it is checked by hand at desktop and phone widths. |
| The API's own error shape for malformed JSON in production | Once other clients call the API. Cloud Functions parses the body before the app runs and answers malformed JSON itself with a plain 400. The same Express app on Cloud Run would answer it in the API's shape, as it does locally and in the tests. |

## How it is built

```
shared/     Validation rules and date helpers, used by both the form and the API
functions/  Express API on Cloud Functions
  routes/         HTTP only
  services/       the patient rules
  repositories/   storage: Firestore, and an in-memory one for tests
  seed/           fictional demo patients
web/        React app on Ant Design, served by Firebase Hosting (which forwards /api to the function)
docs/SPEC.md   The plan, written before the code
```

Good places to start reading: `shared/src/patient.ts` (the rules),
`functions/src/services/patientService.ts` (how an update is merged and
checked), `web/src/pages/RosterPage.tsx` (the main screen).

**Tests.** 71 in total: the shared rules and date maths (38), the API over HTTP
(17), one set of repository expectations run against both stores (the Firestore
run uses the emulator, locally and in CI), and the web helpers (11).

## Sources

1. Motivity, [What your ABA intake process is actually costing your practice](https://www.motivity.net/blog/aba-intake-process-cost)
2. Motivity, [More follow-up emails won't fix a broken ABA intake process](https://www.motivity.net/blog/aba-lost-clients-during-intake)
3. LeadSquared, [Transforming the client journey in ABA therapy](https://www.leadsquared.com/us/industries/healthcare/transforming-the-client-journey-in-aba-therapy/)
4. Emitrr, [How ABA clinics can streamline intake, waitlists and administrative workflows](https://emitrr.com/blog/how-aba-clinics-can-streamline-intake-waitlists-and-administrative-workflows/)
5. Capterra, [Theralytics user reviews](https://www.capterra.com/p/179836/Theralytics/reviews/)
6. SimplePractice, [Reduce billing errors in private practice](https://www.simplepractice.com/blog/reduce-billing-errors-private-practice/)
7. Ensora Health, [How to bill insurance for ABA therapy](https://ensorahealth.com/blog/how-to-bill-insurance-for-aba-therapy/)
8. Experian Health, [State of Claims 2026](https://www.experian.com/blogs/healthcare/state-of-claims-2026/)
9. Capterra, [Total ABA (Rethink) user reviews](https://www.capterra.com/p/268376/Total-ABA/reviews/)
10. Capterra, [AlohaABA user reviews](https://www.capterra.com/p/192774/AlohaABA/reviews/)
11. Finni Health, [For providers](https://www.finnihealth.com/providers)
12. Passage Health, [How to get clients for your ABA therapy practice in 2026](https://www.passagehealth.com/blog/how-to-get-clients-for-your-aba-therapy-practice-in-2026)
13. Finni Health, [For families](https://finnihealth.com)

Sources 1 to 4, 6, 7 and 12 are vendor blogs, and 5, 9 and 10 are individual
user reviews, so I treated them as direction rather than proof.
