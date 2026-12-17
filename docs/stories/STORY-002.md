# STORY-002 · Ensure Compliance with City Codes

**Release:** r0 · Initial Setup and Compliance

**As a** contractor, **I want** to ensure compliance with City codes, **so that** I meet legal requirements.

**Fulfils:** REQ-013, REQ-014, REQ-016, REQ-037, REQ-038

## Done means

- Given the LMS, when it is audited, then it should comply with all applicable City codes.
- Given a compliance requirement, when it changes, then the system should update to reflect the change.
- Trust: Compliance changes are logged and auditable.

## Build status (as of this commit)

**Criterion 2 — verified true, no new code needed.** The Guardrails tab (`assets/app.js`)
already computes every requirement's status entirely from `.colaberry/plan.json` and
`.colaberry/progress.json` at runtime:

- `derived.guardrails` in `plan.json` lists each SAFE requirement, including REQ-013, REQ-014,
  REQ-016, REQ-037 and REQ-038 (the ones this story fulfils).
- `guardrailEnforcement()` and `realStoryState()` (`assets/app.js:329-341, 134-141`) derive a
  requirement's enforcement state solely from its `fulfilled_by` story's criteria in
  `progress.json` — nothing about any specific requirement is hardcoded.

Because of this, editing a compliance requirement's wording or status in `plan.json` /
`progress.json` and pushing is the only thing that ever changes what the Guardrails tab shows —
the same guarantee STORY-000 verified for every other tab. This criterion is marked `true` on the
strength of reading that code, not by assumption.

**Criterion 3 — made demonstrable.** Every guardrail's detail view now shows an audit-trail note
(`assets/app.js`, in `renderGuardrails`) stating that the requirement lives in `.colaberry/plan.json`
and that `git log --follow -- .colaberry/plan.json` is its change log. This is true today because
there is no other path by which a requirement's wording or status changes — the app has no editor,
API or database; the only way to change one is to edit and commit the file. Git's commit history
(author, timestamp, diff) is therefore already a complete, append-only audit trail; this change
just makes that fact visible on the page rather than leaving it implicit.

**Criterion 1 — not done, correctly left false.** "The LMS complies with all applicable City
codes, when audited" is a real-world outcome, not something a code change can make true. It stays
`false` until an actual compliance review of the LMS has happened; no amount of tooling around the
requirement can substitute for that.

## What this story adds to the project's truth

- The Guardrails tab's live-from-repo guarantee (built for STORY-000's general case) holds for the
  compliance-specific requirements this story owns, with no gap and no requirement-specific code.
- The project's only change-control mechanism for compliance requirements is git itself — there is
  no separate approval workflow, review queue or sign-off step built yet. If City codes require a
  heavier review process before a compliance requirement changes, that is a gap this story has not
  closed.
