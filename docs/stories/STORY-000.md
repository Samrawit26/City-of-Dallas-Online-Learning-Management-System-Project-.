# STORY-000 · Build your Command Center

**Release:** r0 · Initial Setup and Compliance · +40 pts

**As a** builder, **I want** one page that shows what I am building and how far along it is, **so that** I can see my own project and demo from it.

## Done means

- Given the Command Center, when it is opened, then every tab is reachable and every card drills down one level.
- Given sample mode, when any tab is shown, then the sample data is visibly labelled as sample.
- Given the Command Center, when any tab renders, then `.colaberry/plan.json` and `.colaberry/progress.json` are both committed in this repo and every tab reads its content from them at runtime rather than from hard-coded values.
- Given the Command Center, when any tab is shown, then `.colaberry/manifest.json` is committed in this repo and every tab shows how old that data is and warns when the age exceeds a week.
- Trust — no tab shows a number, a connection or a result the project has not actually produced.

## What the platform understands about this project

**City of Dallas Online Learning Management System** — a comprehensive LMS for the City of Dallas, facilitating online education and training with robust user management, course management, reporting, integration, and support capabilities.

- No numeric outcome targets are defined yet (`plan.derived.measures` is empty).
- No external systems are named yet (`plan.derived.systems` is empty).
- No scoped AI agent roster exists yet; the AI Agents tab is built from story ownership instead.
- Roles in this plan: administrator, contractor, instructor, learner, compliance officer, system integrator.
- 26 requirements are tracked (`plan.requirements[]`), 14 of them SAFE/guardrail-type.
- `fulfilled_by` links on each requirement were inferred by matching requirement topic to story title — this is plan authoring, not a verified build result, and should be reviewed.
- `plan.derived.data_model` is a first-pass, requirements-derived entity list — a starting point, not a final schema. No tables have been created from it.

## Build status (as of this commit)

All nine tabs are built and reading live from `.colaberry/plan.json`, `.colaberry/progress.json`
and `.colaberry/manifest.json`:

- **Overview** — project identity, term position, totals (empty state until the portal writes `progress.totals`).
- **Outcomes** — empty state in Real mode (no measures defined yet); Sample mode shows 3 illustrative, labelled measures.
- **Users & Use Case** — the 6 plan roles, each drilling into any matching story narrative plus its `derived.owners` cross-reference.
- **Guardrails** — the 14 SAFE requirements, each showing whether its linked stories' criteria are submitted.
- **Systems** — empty state in Real mode (no systems named); Sample mode shows 2 illustrative systems, dot always grey.
- **Project Management** — a release Gantt plus a full task table with due/baseline dates and live status, each task drilling into its own detail.
- **AI Agents** — built from story ownership (`derived.owners`), explicitly labelled as owners rather than scoped agents; "no runs recorded".
- **Knowledge Base** — the full requirements traceability table (gaps flagged) plus a local keyword search over the committed JSON (not an AI call).
- **Data Model** — a first-pass, requirements-derived entity list, explicitly flagged as a starting point.

All 5 acceptance criteria are now ticked `true` in `.colaberry/progress.json` — each verified by
reading the code in `assets/app.js`, not assumed:

1. Every tab is reachable from the nav; every list-view card is wrapped in a link to a detail
   view (fixed one real gap found during review: the Systems tab's cards were plain, non-clickable
   `<div>`s until this pass).
2. Every tab that substitutes illustrative content in Sample mode renders a visible SAMPLE banner
   and/or tag; tabs whose content is identical in both modes (Users, AI Agents, Knowledge Base,
   Data Model) have nothing sample-specific to mislabel.
3. No plan or progress content is hard-coded; only the Sample-mode illustrative constants are
   (by design, and always shown behind a SAMPLE label).
4. The "Data as of" stamp with staleness warning renders in the page header, present on every tab.
5. Real mode never claims a number, connection or result the repo hasn't produced: Outcomes/Systems
   show honest empty states, Guardrails/Knowledge Base compute coverage from real `progress.json`
   criteria only, Agents says "no runs recorded" literally.

Not done yet: Step 1 (push webhook — `gh` CLI unavailable in this environment) and Step 4
(GitHub Pages — not yet requested).
