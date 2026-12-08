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

- Overview tab: built, reading live from `.colaberry/plan.json` and `.colaberry/progress.json`.
- Outcomes, Users & Use Cases, Guardrails, Systems, Project Management, AI Agents, Knowledge Base, Data Model tabs: present and reachable, showing a "not built yet" state per the brief's pause-at-Overview instruction.
- No acceptance criterion below is ticked yet in `.colaberry/progress.json` — criterion 1 explicitly cannot be true until all nine tabs are actually built, not just reachable.
- Say **build the rest** to continue past this checkpoint.
