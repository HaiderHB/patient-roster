# Spec

Written before any code. The README explains the reasoning; this is the plan.

## Problem

A provider running a small ABA (autism therapy) practice needs to enter and view
patients: first, middle and last name, date of birth, status (Inquiry,
Onboarding, Active, Churned) and address. Data is fictional.

The brief is short on purpose, so the scope below is my reading of it.

## Who uses it

One practice owner or office admin, at a desk or on a phone between sessions.
They add one family at a time (a phone call, an email, a web form), and they
come back to answer one question: where does each family stand?

## In scope

1. **Roster.** Every patient with name, age, date of birth, status, days in the
   current status and city. Filter by status (with counts), search by name.
2. **Add and edit.** One form, every field visible. Date of birth is typed, not
   picked from a calendar.
3. **Status as a lifecycle.** Change status in one click from the roster. Every
   change is recorded with its date.
4. **Patient page.** A read view with the status history.

## Rules

- First and last name are always required. Middle name is optional.
- An **Inquiry can be saved with only a name**. A first phone call rarely
  includes a date of birth and a full address.
- A patient can only be **Active with a complete record**: date of birth,
  street, city, state and ZIP.
- Any field that is filled in must be valid, whatever the status:
  - Date of birth is a real calendar date, not in the future.
  - State is one of the 50 US states or DC. ZIP is 5 digits or ZIP+4.
- Any status can move to any other. Each move is written to the history.
- Patients are not deleted. Churned is how a record is closed.

## Data model

`patients/{id}`

| Field | Type | Notes |
|---|---|---|
| firstName, lastName | string | required |
| middleName | string or null | |
| dateOfBirth | `YYYY-MM-DD` string or null | a calendar date, never a timestamp |
| status | `inquiry` \| `onboarding` \| `active` \| `churned` | |
| statusSince | timestamp | when the current status began |
| address | `{ line1, line2, city, state, zip }` | each string or null; ZIP is text |
| createdAt, updatedAt | timestamp | |

`patients/{id}/statusHistory/{id}`: `{ from, to, at }`

## API

| Method | Path | Result |
|---|---|---|
| GET | `/api/patients` | every patient, sorted by name |
| POST | `/api/patients` | create, `201` |
| GET | `/api/patients/:id` | one patient with its status history |
| PATCH | `/api/patients/:id` | change any subset of fields |

Errors share one shape: `{ error: { code, message, fields? } }`, where `fields`
maps a field path (`address.zip`) to a message the form can show.

## Architecture

- `shared/`: validation rules and date helpers, used by both the form and the API.
- `functions/`: Express API on Cloud Functions. Routes, then a service that owns
  the rules, then a repository that owns storage (Firestore, plus an in-memory
  one for tests).
- `web/`: React and TypeScript, served by Firebase Hosting, which forwards
  `/api/**` to the function so the browser sees one origin.

## Out of scope

Login and roles, multiple practices, audit log, delete, duplicate detection,
CSV import, document upload, address autocomplete.

## Build order

1. This spec
2. Shared rules, with tests
3. API, with tests
4. Web app
5. Firebase config, seed data, CI
6. README
