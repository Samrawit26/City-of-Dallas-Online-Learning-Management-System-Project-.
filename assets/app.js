// Command Center app shell. Reads .colaberry/plan.json, progress.json and
// manifest.json at runtime — nothing from those files is ever hard-coded here.
// Illustrative SAMPLE_* constants below are the one deliberate exception:
// they exist only to show the shape of a tab in Sample mode and are always
// rendered behind a visible SAMPLE label.

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "outcomes", label: "Outcomes" },
  { key: "users", label: "Users & Use Case" },
  { key: "guardrails", label: "Guardrails" },
  { key: "systems", label: "Systems" },
  { key: "projectmgmt", label: "Project Management" },
  { key: "agents", label: "AI Agents" },
  { key: "knowledgebase", label: "Knowledge Base" },
  { key: "datamodel", label: "Data Model" },
];

const state = {
  plan: null,
  progress: null,
  manifest: null,
  loadError: null,
  mode: localStorage.getItem("colaberry_mode") === "sample" ? "sample" : "real",
};

// ---- Sample-mode illustrative data (never read as fact anywhere) ----

const SAMPLE_STORY_STATES = {
  "STORY-001": "submitted", "STORY-002": "submitted", "STORY-003": "submitted",
  "STORY-012": "submitted", "STORY-013": "submitted",
  "STORY-004": "in_progress", "STORY-005": "in_progress", "STORY-014": "not_started", "STORY-018": "not_started",
  "STORY-006": "not_started", "STORY-007": "not_started",
  "STORY-008": "not_started", "STORY-009": "not_started", "STORY-015": "not_started", "STORY-019": "not_started",
  "STORY-010": "not_started", "STORY-011": "not_started", "STORY-016": "not_started", "STORY-017": "not_started",
};

const SAMPLE_TOTALS = { stories_submitted: 5, stories_total: 20, criteria_passed: 27, criteria_total: 58, points_awarded: 150 };

const SAMPLE_MEASURES = [
  { id: "m-completion", statement: "Course completion rate across all assigned learners." },
  { id: "m-ttc", statement: "Average time-to-competency for new-hire training paths." },
  { id: "m-audit", statement: "Compliance audit pass rate on annual review." },
];

const SAMPLE_SYSTEMS = [
  { name: "Dallas SSO (Okta)", purpose: "Employee and contractor identity" },
  { name: "City of Dallas ERP", purpose: "Finance / payroll integration" },
];

// ---- Fetch + helpers ----

async function fetchJSON(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path} responded ${res.status}`);
  return res.json();
}

async function loadData() {
  try {
    const [plan, progress, manifest] = await Promise.all([
      fetchJSON(".colaberry/plan.json"),
      fetchJSON(".colaberry/progress.json"),
      fetchJSON(".colaberry/manifest.json"),
    ]);
    state.plan = plan;
    state.progress = progress;
    state.manifest = manifest;
    state.loadError = null;
  } catch (err) {
    state.loadError = err.message || String(err);
  }
}

function fmtDate(iso) {
  if (!iso) return "unknown";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  // Date-only strings (e.g. "2026-11-20") parse as UTC midnight; format them
  // in UTC too, so they read as the same calendar day in every timezone.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric", timeZone: dateOnly ? "UTC" : undefined });
}

function relativeAge(iso) {
  const then = new Date(iso);
  if (isNaN(then)) return "unknown age";
  const days = Math.floor((Date.now() - then.getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function ageInDays(iso) {
  const then = new Date(iso);
  if (isNaN(then)) return Infinity;
  return (Date.now() - then.getTime()) / 86400000;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function isSample() { return state.mode === "sample"; }

function storyById(id) {
  return (state.plan?.stories || []).find((s) => s.id === id) || null;
}

function requirementById(id) {
  return (state.plan?.requirements || []).find((r) => r.id === id) || null;
}

function releaseByKey(key) {
  return (state.plan?.releases || []).find((r) => r.key === key) || null;
}

function ownerByRole(roleName) {
  return (state.plan?.derived?.owners || []).find(
    (o) => o.role.toLowerCase() === String(roleName).toLowerCase()
  ) || null;
}

function findStoryProgress(storyId) {
  return (state.progress?.stories || []).find((s) => s.id === storyId) || null;
}

// A story's REAL display state is derived only from the criteria actually
// recorded in progress.json — never inferred, never defaulted to "verified".
// "submitted" means every recorded criterion is ticked true AND committed;
// this app has no way to know whether the portal has separately verified it.
function realStoryState(storyId) {
  const p = findStoryProgress(storyId);
  if (!p || !p.criteria || p.criteria.length === 0) return "not_started";
  const passed = p.criteria.filter((c) => c.passed).length;
  if (passed === 0) return "not_started";
  if (passed === p.criteria.length) return "submitted";
  return "in_progress";
}

// STORY-000 always shows its real state, even in Sample mode, since it is
// the story describing this very page. Every other story's state is swapped
// for an illustrative one in Sample mode, clearly labelled SAMPLE wherever shown.
function effectiveStoryState(storyId) {
  if (isSample() && storyId !== "STORY-000") {
    return SAMPLE_STORY_STATES[storyId] || "not_started";
  }
  return realStoryState(storyId);
}

function stateLabel(st) {
  return { not_started: "Not started", in_progress: "In progress", submitted: "Submitted" }[st] || st;
}

function statusDot(st) {
  return `<span class="status-dot ${st}"></span>`;
}

function sampleBanner() {
  return `<div class="sample-banner">SAMPLE DATA — this is illustrative, not from your repo.</div>`;
}

function emptyState(text) {
  return `<div class="empty-state">${text}</div>`;
}

function card(href, inner) {
  return `<a class="card clickable" href="${href}">${inner}</a>`;
}

function backLink(href, label) {
  return `<a class="back-link" href="${href}">&larr; ${escapeHtml(label)}</a>`;
}

// ---- Header / nav ----

function renderHeader() {
  const name = state.plan?.project?.name || "Command Center";
  const descriptor = state.plan?.project?.descriptor || "";
  document.querySelector("#app-title").textContent = name;
  document.querySelector("#app-descriptor").textContent = descriptor;

  const stamp = document.querySelector("#data-as-of");
  if (state.manifest?.generated_at) {
    const stale = ageInDays(state.manifest.generated_at) > 7;
    stamp.textContent = `Data as of ${fmtDate(state.manifest.generated_at)} (${relativeAge(state.manifest.generated_at)})${stale ? " — sync from the portal to refresh" : ""}`;
    stamp.classList.toggle("stale", stale);
  } else {
    stamp.textContent = "Data as of: unknown — .colaberry/manifest.json not found";
    stamp.classList.add("stale");
  }

  document.querySelectorAll(".sample-toggle button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.mode);
  });
}

function renderNav(activeKey) {
  const nav = document.querySelector("#tabs");
  nav.innerHTML = TABS.map(
    (t) => `<a href="#/${t.key}" class="${t.key === activeKey ? "active" : ""}">${t.label}</a>`
  ).join("");
}

// ---- Tab: Overview ----

function renderOverview() {
  const plan = state.plan;
  if (!plan) return emptyState("No plan data available.");
  const sample = isSample();

  const schedule = plan.schedule || {};
  const today = new Date();
  const start = new Date(schedule.build_start);
  const end = new Date(schedule.build_end);
  let termHtml = emptyState("Schedule not defined yet.");
  if (!isNaN(start) && !isNaN(end)) {
    const totalDays = Math.max(1, Math.round((end - start) / 86400000));
    const elapsed = Math.min(totalDays, Math.max(0, Math.round((today - start) / 86400000)));
    const currentRelease = (plan.releases || []).find((r) => {
      const rs = new Date(r.starts_on), re = new Date(r.ends_on);
      return today >= rs && today <= re;
    });
    termHtml = `
      <div class="big-number">Day ${elapsed} of ${totalDays}</div>
      <div>Build: ${fmtDate(schedule.build_start)} &rarr; ${fmtDate(schedule.build_end)}</div>
      <div>Demo day: ${fmtDate(schedule.demo_day)}</div>
      ${currentRelease ? `<div>Current release: ${escapeHtml(currentRelease.name)}</div>` : `<div>No release is active today.</div>`}
    `;
  }

  let totalsHtml;
  if (sample) {
    const t = SAMPLE_TOTALS;
    totalsHtml = `
      <div class="tag" style="margin-bottom:8px;">SAMPLE</div>
      <div>Stories submitted: ${t.stories_submitted} of ${t.stories_total}</div>
      <div>Criteria passed: ${t.criteria_passed} of ${t.criteria_total}</div>
      <div>Points awarded: ${t.points_awarded}</div>
    `;
  } else if (state.progress && state.progress.totals) {
    const t = state.progress.totals;
    totalsHtml = `
      <div>Stories verified: ${t.stories_verified} of ${t.stories_total}</div>
      <div>Criteria passed: ${t.criteria_passed} of ${t.criteria_total}</div>
      <div>Points awarded: ${t.points_awarded}</div>
    `;
  } else {
    totalsHtml = emptyState("Not yet calculated — these totals are written by the portal once it has synced this repo.");
  }

  const storyCount = (plan.stories || []).length;
  const requirementCount = (plan.requirements || []).length;

  return `
    ${sample ? sampleBanner() : ""}
    <div class="card-grid">
      ${card("#/knowledgebase", `<h3>${escapeHtml(plan.project?.name || "")}</h3><p>${escapeHtml(plan.project?.descriptor || "")}</p>`)}
      ${card("#/projectmgmt", `<h3>Where we are</h3>${termHtml}`)}
      ${card("#/projectmgmt", `<h3>Totals</h3>${totalsHtml}`)}
      ${card("#/knowledgebase", `<h3>Scope</h3><div>${storyCount} stories</div><div>${requirementCount} requirements</div>`)}
    </div>
  `;
}

// ---- Tab: Outcomes ----

function renderOutcomes(rest) {
  const sample = isSample();
  const measures = state.plan?.derived?.measures || [];

  if (sample) {
    if (rest[0]) {
      const m = SAMPLE_MEASURES.find((x) => x.id === rest[0]);
      if (!m) return emptyState("Sample measure not found.");
      return `${sampleBanner()}${backLink("#/outcomes", "Outcomes")}
        <div class="card"><h3>${escapeHtml(m.statement)}</h3>
        <p>This is a sample measure. No real numeric target has been set in the plan yet — this card exists only to show the tab's shape.</p></div>`;
    }
    return `${sampleBanner()}<div class="card-grid">
      ${SAMPLE_MEASURES.map((m) => card(`#/outcomes/${m.id}`, `<h3>${escapeHtml(m.statement)}</h3><div class="tag">SAMPLE</div>`)).join("")}
    </div>`;
  }

  if (measures.length === 0) {
    return emptyState("No outcome measures are defined in the plan yet. This tab will show one card per measure once plan.derived.measures is populated.");
  }
  if (rest[0]) {
    const m = measures.find((x) => x.id === rest[0]);
    if (!m) return emptyState("Measure not found.");
    return `${backLink("#/outcomes", "Outcomes")}<div class="card"><h3>${escapeHtml(m.statement)}</h3></div>`;
  }
  return `<div class="card-grid">${measures.map((m) => card(`#/outcomes/${m.id}`, `<h3>${escapeHtml(m.statement)}</h3>`)).join("")}</div>`;
}

// ---- Tab: Users & Use Case ----

function renderUsers(rest) {
  const roles = state.plan?.derived?.roles || [];
  if (roles.length === 0) return emptyState("No roles are defined in the plan yet.");

  if (rest[0]) {
    const role = decodeURIComponent(rest[0]);
    const narrativeStories = (state.plan?.stories || []).filter(
      (s) => s.narrative && s.narrative.toLowerCase().includes(`as a ${role.toLowerCase()}`)
    );
    const owner = ownerByRole(role);
    return `
      ${backLink("#/users", "Users & Use Case")}
      <div class="card">
        <h3>${escapeHtml(role)}</h3>
        ${narrativeStories.length
          ? narrativeStories.map((s) => `<p>&ldquo;${escapeHtml(s.narrative)}&rdquo; <span class="breadcrumb">— ${escapeHtml(s.id)}</span></p>`).join("")
          : `<p class="breadcrumb">No story narrative recorded yet for this role. Narratives are captured in plan.stories[].narrative as stories are written up — only STORY-000 has one so far.</p>`}
        ${owner
          ? `<p>Owns: ${owner.story_ids.map((id) => `<a class="tag" href="#/projectmgmt/${id}">${escapeHtml(id)}</a>`).join(" ")}</p>`
          : `<p class="breadcrumb">No story ownership recorded for this exact role name.</p>`}
      </div>
    `;
  }

  return `<div class="card-grid">${roles.map((r) => card(`#/users/${encodeURIComponent(r)}`, `<h3>${escapeHtml(r)}</h3>`)).join("")}</div>`;
}

// ---- Tab: Guardrails ----

function guardrailEnforcement(req) {
  const ids = req?.fulfilled_by || [];
  if (ids.length === 0) return { backed: false, note: "No story is linked to this requirement yet." };
  const states = ids.map((id) => ({ id, st: effectiveStoryState(id) }));
  const allSubmitted = states.every((x) => x.st === "submitted");
  return {
    backed: allSubmitted,
    note: allSubmitted
      ? "Backed by stories whose criteria are submitted."
      : "Not yet enforced — this is a promise made, not yet kept.",
    states,
  };
}

function renderGuardrails(rest) {
  const sample = isSample();
  const guardrails = state.plan?.derived?.guardrails || [];
  if (guardrails.length === 0) return emptyState("The plan has no SAFE requirement yet, so there is nothing to show here. Worth fixing before building further.");

  if (rest[0]) {
    const g = guardrails.find((x) => x.id === rest[0]);
    if (!g) return emptyState("Guardrail not found.");
    const req = requirementById(g.id);
    const enf = guardrailEnforcement(req);
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/guardrails", "Guardrails")}
      <div class="card">
        <h3>${escapeHtml(g.id)}</h3>
        <p>${escapeHtml(g.statement)}</p>
        <p>${escapeHtml(enf.note)}</p>
        ${enf.states ? `<p>${enf.states.map((x) => `<a class="tag" href="#/projectmgmt/${x.id}">${escapeHtml(x.id)} ${statusDot(x.st)}${escapeHtml(stateLabel(x.st))}</a>`).join(" ")}</p>` : ""}
        <p>Audit trail: this requirement's wording and status live in <em>.colaberry/plan.json</em>, committed to this repo. Every change to it is a git commit — run <em>git log --follow -- .colaberry/plan.json</em> to see who changed it, when, and why.</p>
      </div>
    `;
  }

  return `
    ${sample ? sampleBanner() : ""}
    <div class="card-grid">
      ${guardrails.map((g) => {
        const req = requirementById(g.id);
        const enf = guardrailEnforcement(req);
        return card(`#/guardrails/${g.id}`, `<h3>${escapeHtml(g.id)}</h3><p>${escapeHtml(g.statement)}</p><div class="tag ${enf.backed ? "" : "gap"}">${enf.backed ? "Backed" : "Not yet enforced"}</div>`);
      }).join("")}
    </div>
  `;
}

// ---- Tab: Systems ----

function renderSystems(rest) {
  const sample = isSample();
  const systems = state.plan?.derived?.systems || [];

  if (sample) {
    if (rest[0]) {
      const s = SAMPLE_SYSTEMS.find((x) => x.name === decodeURIComponent(rest[0]));
      if (!s) return emptyState("Sample system not found.");
      return `${sampleBanner()}${backLink("#/systems", "Systems")}
        <div class="card"><h3>${statusDot("not_started")}${escapeHtml(s.name)}</h3><p>${escapeHtml(s.purpose)}</p>
        <p class="breadcrumb">Grey: not checked from here. No local system in this repo verifies live connectivity — this is illustrative only.</p></div>`;
    }
    return `${sampleBanner()}<div class="card-grid">
      ${SAMPLE_SYSTEMS.map((s) => card(`#/systems/${encodeURIComponent(s.name)}`, `<h3>${statusDot("not_started")}${escapeHtml(s.name)} <span class="tag">SAMPLE</span></h3><p>${escapeHtml(s.purpose)}</p>`)).join("")}
    </div>`;
  }

  if (systems.length === 0) {
    return emptyState("Your plan names no external system yet.");
  }
  if (rest[0]) {
    const name = decodeURIComponent(rest[0]);
    if (!systems.includes(name)) return emptyState("System not found.");
    return `${backLink("#/systems", "Systems")}<div class="card"><h3>${statusDot("not_started")}${escapeHtml(name)}</h3><p class="breadcrumb">Grey: not checked from here.</p></div>`;
  }
  return `<div class="card-grid">${systems.map((s) => card(`#/systems/${encodeURIComponent(s)}`, `<h3>${statusDot("not_started")}${escapeHtml(s)}</h3><p class="breadcrumb">Grey: not checked from here.</p>`)).join("")}</div>`;
}

// ---- Tab: Project Management ----

function renderProjectMgmt(rest) {
  const plan = state.plan;
  if (!plan) return emptyState("No plan data available.");
  const sample = isSample();

  if (rest[0] && rest[0].startsWith("STORY-")) {
    const s = storyById(rest[0]);
    if (!s) return emptyState("Story not found.");
    const st = effectiveStoryState(s.id);
    const slipped = s.due_on !== s.due_baseline_on;
    const prog = findStoryProgress(s.id);
    return `
      ${sample && s.id !== "STORY-000" ? sampleBanner() : ""}
      ${backLink("#/projectmgmt", "Project Management")}
      <div class="card">
        <h3>${escapeHtml(s.id)} — ${escapeHtml(s.title)}</h3>
        <p>Release: ${escapeHtml(s.release)}</p>
        <p>${statusDot(st)}${escapeHtml(stateLabel(st))}</p>
        <p>Due: ${fmtDate(s.due_on)}${slipped ? ` (first given ${fmtDate(s.due_baseline_on)} — slipped)` : " (on original schedule)"}</p>
        ${s.narrative ? `<p>&ldquo;${escapeHtml(s.narrative)}&rdquo;</p>` : ""}
        ${prog && prog.criteria && prog.criteria.length
          ? `<h3>Acceptance criteria</h3>` + prog.criteria.map((c) => `<p>${c.passed ? "&#9745;" : "&#9744;"} ${escapeHtml(c.text)}</p>`).join("")
          : `<p class="breadcrumb">No acceptance criteria recorded for this story in progress.json yet.</p>`}
      </div>
    `;
  }

  const releases = plan.releases || [];
  const start = new Date(plan.schedule?.build_start);
  const end = new Date(plan.schedule?.build_end);
  const totalMs = end - start;

  const ganttRows = releases.map((r) => {
    const rs = new Date(r.starts_on), re = new Date(r.ends_on);
    const left = totalMs > 0 ? Math.max(0, ((rs - start) / totalMs) * 100) : 0;
    const width = totalMs > 0 ? Math.max(2, ((re - rs) / totalMs) * 100) : 100;
    return `
      <div class="gantt-row">
        <div>${escapeHtml(r.name)} <span class="breadcrumb">(${r.key})</span>${r.is_demo_target ? ' <span class="tag">demo</span>' : ""}</div>
        <div class="gantt-track"><div class="gantt-bar${r.is_demo_target ? " demo" : ""}" style="left:${left}%;width:${width}%;"></div></div>
      </div>
    `;
  }).join("");

  const taskRows = (plan.stories || []).map((s) => {
    const st = effectiveStoryState(s.id);
    const slipped = s.due_on !== s.due_baseline_on;
    return `<tr>
      <td><a href="#/projectmgmt/${s.id}">${escapeHtml(s.id)}</a></td>
      <td>${escapeHtml(s.title)}</td>
      <td>${escapeHtml(s.release)}</td>
      <td>${fmtDate(s.due_on)}${slipped ? " *" : ""}</td>
      <td>${statusDot(st)}${escapeHtml(stateLabel(st))}</td>
    </tr>`;
  }).join("");

  return `
    ${sample ? sampleBanner() : ""}
    <h3>Releases</h3>
    ${ganttRows || emptyState("No releases defined.")}
    <h3 style="margin-top:24px;">Tasks</h3>
    <table class="kb-table">
      <thead><tr><th>Story</th><th>Title</th><th>Release</th><th>Due</th><th>Status</th></tr></thead>
      <tbody>${taskRows}</tbody>
    </table>
    <p class="breadcrumb">* due date differs from when it was first given (slippage).</p>
  `;
}

// ---- Tab: AI Agents ----

function renderAgents(rest) {
  const owners = state.plan?.derived?.owners || [];
  if (owners.length === 0) return emptyState("No story ownership is recorded in the plan yet.");

  if (rest[0]) {
    const role = decodeURIComponent(rest[0]);
    const o = owners.find((x) => x.role.toLowerCase() === role.toLowerCase());
    if (!o) return emptyState("Owner not found.");
    return `
      ${backLink("#/agents", "AI Agents")}
      <div class="card">
        <h3>${escapeHtml(o.role)}</h3>
        <p class="breadcrumb">This is a story owner, not a scoped AI agent — the plan does not carry a scoped agent roster yet.</p>
        <p>Owns: ${o.story_ids.map((id) => {
          const s = storyById(id);
          return `<a class="tag" href="#/projectmgmt/${id}">${escapeHtml(id)}${s ? " — " + escapeHtml(s.title) : ""}</a>`;
        }).join(" ")}</p>
        <p>Skills: no skills registered yet.</p>
        <p>Runs: no runs recorded.</p>
      </div>
    `;
  }

  return `
    <p class="breadcrumb">These are story owners, not scoped AI agents. The plan does not carry a scoped agent roster yet.</p>
    <div class="card-grid">
      ${owners.map((o) => card(`#/agents/${encodeURIComponent(o.role)}`, `<h3>${escapeHtml(o.role)}</h3><div>${o.story_ids.length} stor${o.story_ids.length === 1 ? "y" : "ies"} owned</div><div class="breadcrumb">no runs recorded</div>`)).join("")}
    </div>
  `;
}

// ---- Tab: Knowledge Base ----

function buildSearchIndex() {
  const plan = state.plan;
  const idx = [];
  (plan.requirements || []).forEach((r) => idx.push({
    text: `${r.id} ${r.statement}`, tabLabel: r.kind === "SAFE" ? "Guardrails" : "Knowledge Base",
    href: r.kind === "SAFE" ? `#/guardrails/${r.id}` : `#/knowledgebase/${r.id}`,
  }));
  (plan.stories || []).forEach((s) => idx.push({
    text: `${s.id} ${s.title} ${s.narrative || ""}`, tabLabel: "Project Management", href: `#/projectmgmt/${s.id}`,
  }));
  (plan.releases || []).forEach((r) => idx.push({
    text: `${r.key} ${r.name}`, tabLabel: "Project Management", href: `#/projectmgmt`,
  }));
  (plan.derived?.owners || []).forEach((o) => idx.push({
    text: `${o.role}`, tabLabel: "AI Agents", href: `#/agents/${encodeURIComponent(o.role)}`,
  }));
  return idx;
}

function runKbSearch(query) {
  const q = query.trim().toLowerCase();
  const box = document.querySelector("#kb-answer");
  if (!box) return;
  if (!q) { box.innerHTML = ""; return; }
  const matches = buildSearchIndex().filter((e) => e.text.toLowerCase().includes(q)).slice(0, 5);
  if (matches.length === 0) {
    box.innerHTML = `<div class="kb-answer">I can't answer that from the data on this page.</div>`;
    return;
  }
  box.innerHTML = `<div class="kb-answer">${matches.map((m) => `<p><a href="${m.href}">${escapeHtml(m.text.slice(0, 140))}</a> <span class="breadcrumb">(from ${escapeHtml(m.tabLabel)})</span></p>`).join("")}</div>`;
}

function renderKnowledgeBase(rest) {
  const plan = state.plan;
  if (!plan) return emptyState("No plan data available.");

  if (rest[0]) {
    const r = requirementById(rest[0]);
    if (!r) return emptyState("Requirement not found.");
    const linked = (r.fulfilled_by || []).map((id) => storyById(id)).filter(Boolean);
    return `
      ${backLink("#/knowledgebase", "Knowledge Base")}
      <div class="card">
        <h3>${escapeHtml(r.id)} <span class="tag ${r.kind === "SAFE" ? "safe" : "func"}">${escapeHtml(r.kind)}</span></h3>
        <p>${escapeHtml(r.statement)}</p>
        <p class="breadcrumb">Priority: ${escapeHtml(r.priority)} · Cluster: ${escapeHtml(r.cluster)}</p>
        ${linked.length
          ? `<p>Covered by: ${linked.map((s) => `<a class="tag" href="#/projectmgmt/${s.id}">${escapeHtml(s.id)} ${statusDot(effectiveStoryState(s.id))}${escapeHtml(stateLabel(effectiveStoryState(s.id)))}</a>`).join(" ")}</p>`
          : `<p class="tag gap">Gap — no story covers this requirement yet</p>`}
      </div>
    `;
  }

  const rows = (plan.requirements || []).map((r) => {
    const linked = (r.fulfilled_by || []).map((id) => storyById(id)).filter(Boolean);
    const gap = linked.length === 0;
    return `<tr>
      <td><a href="#/knowledgebase/${r.id}">${escapeHtml(r.id)}</a></td>
      <td>${escapeHtml(r.statement)}</td>
      <td><span class="tag ${r.kind === "SAFE" ? "safe" : "func"}">${escapeHtml(r.kind)}</span></td>
      <td>${gap ? '<span class="tag gap">gap</span>' : linked.map((s) => escapeHtml(s.id)).join(", ")}</td>
    </tr>`;
  }).join("");

  return `
    <input class="kb-search" id="kb-search-input" placeholder="Ask about this project's requirements, stories or releases…">
    <div id="kb-answer"></div>
    <h3>Requirements traceability</h3>
    <table class="kb-table">
      <thead><tr><th>ID</th><th>Statement</th><th>Kind</th><th>Covered by</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

// ---- Tab: Data Model ----

function renderDataModel(rest) {
  const entities = state.plan?.derived?.data_model || [];
  if (entities.length === 0) return emptyState("No data model entities derived yet.");

  if (rest[0]) {
    const e = entities.find((x) => x.entity === decodeURIComponent(rest[0]));
    if (!e) return emptyState("Entity not found.");
    return `
      ${backLink("#/datamodel", "Data Model")}
      <div class="card">
        <h3>${escapeHtml(e.entity)}</h3>
        <p>Fields: ${e.fields.map((f) => `<span class="tag">${escapeHtml(f)}</span>`).join(" ")}</p>
        <p>Relationships: ${e.relationships.map((r) => escapeHtml(r)).join("; ")}</p>
      </div>
    `;
  }

  return `
    <p class="breadcrumb">A first-pass model derived from the requirements — a starting point, not the final schema. Review before any table is created.</p>
    <div class="card-grid">${entities.map((e) => card(`#/datamodel/${encodeURIComponent(e.entity)}`, `<h3>${escapeHtml(e.entity)}</h3><div class="breadcrumb">${e.fields.length} fields</div>`)).join("")}</div>
  `;
}

// ---- Router ----

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [key, ...rest] = hash.split("/");
  return { key: key || "overview", rest };
}

function render() {
  const { key, rest } = currentRoute();
  const tab = TABS.find((t) => t.key === key) || TABS[0];

  renderHeader();
  renderNav(tab.key);

  const main = document.querySelector("#main");

  if (state.loadError) {
    main.innerHTML = emptyState(
      `Could not load .colaberry data (${escapeHtml(state.loadError)}). ` +
      `If you opened this file directly from disk, your browser blocks fetch() for local files — ` +
      `serve it over http (e.g. "python -m http.server" from the repo root, or GitHub Pages) and reload.`
    );
    return;
  }

  switch (tab.key) {
    case "overview": main.innerHTML = renderOverview(); break;
    case "outcomes": main.innerHTML = renderOutcomes(rest); break;
    case "users": main.innerHTML = renderUsers(rest); break;
    case "guardrails": main.innerHTML = renderGuardrails(rest); break;
    case "systems": main.innerHTML = renderSystems(rest); break;
    case "projectmgmt": main.innerHTML = renderProjectMgmt(rest); break;
    case "agents": main.innerHTML = renderAgents(rest); break;
    case "knowledgebase": main.innerHTML = renderKnowledgeBase(rest); break;
    case "datamodel": main.innerHTML = renderDataModel(rest); break;
    default: main.innerHTML = emptyState("Unknown tab.");
  }

  const kbInput = document.querySelector("#kb-search-input");
  if (kbInput) {
    kbInput.addEventListener("keyup", () => runKbSearch(kbInput.value));
  }
}

function setMode(mode) {
  state.mode = mode;
  localStorage.setItem("colaberry_mode", mode);
  render();
}

window.addEventListener("hashchange", render);
document.addEventListener("DOMContentLoaded", async () => {
  document.querySelectorAll(".sample-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });
  await loadData();
  render();
});
