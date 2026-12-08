// Command Center app shell. Reads .colaberry/plan.json, progress.json and
// manifest.json at runtime — nothing from those files is ever hard-coded here.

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

const BUILT_TABS = new Set(["overview"]); // flips as the rest gets built

const state = {
  plan: null,
  progress: null,
  manifest: null,
  loadError: null,
  mode: localStorage.getItem("colaberry_mode") === "sample" ? "sample" : "real",
};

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
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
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

function findStoryProgress(storyId) {
  if (!state.progress) return null;
  return (state.progress.stories || []).find((s) => s.id === storyId) || null;
}

// A story's displayed state is derived only from the criteria actually
// recorded in progress.json — never inferred, never defaulted to "verified".
function storyDisplayState(storyId) {
  const p = findStoryProgress(storyId);
  if (!p || !p.criteria || p.criteria.length === 0) return "not_started";
  const passed = p.criteria.filter((c) => c.passed).length;
  if (passed === 0) return "not_started";
  if (passed === p.criteria.length) return "submitted";
  return "in_progress";
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function sampleBanner() {
  return `<div class="sample-banner">SAMPLE DATA — this is illustrative, not from your repo.</div>`;
}

function pauseBanner() {
  return `<div class="pause-banner">
    Build is paused here for review. The Overview tab is built and reading live data.
    The other eight tabs are stubs — reachable, but not built yet.
    Say <strong>"build the rest"</strong> to continue.
  </div>`;
}

function emptyState(text) {
  return `<div class="empty-state">${escapeHtml(text)}</div>`;
}

// ---- Header ----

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
  const sample = state.mode === "sample";

  if (!plan) {
    return emptyState("No plan data available.");
  }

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
      <div>Build: ${fmtDate(schedule.build_start)} → ${fmtDate(schedule.build_end)}</div>
      <div>Demo day: ${fmtDate(schedule.demo_day)}</div>
      ${currentRelease ? `<div>Current release: ${escapeHtml(currentRelease.name)}</div>` : `<div>No release is active today.</div>`}
    `;
  }

  let totalsHtml;
  if (sample) {
    totalsHtml = `
      <div class="tag" style="margin-bottom:8px;">SAMPLE</div>
      <div>Stories verified: 7 of 20</div>
      <div>Criteria passed: 32 of 58</div>
      <div>Points awarded: 180</div>
    `;
  } else if (plan && state.progress && state.progress.totals) {
    const t = state.progress.totals;
    totalsHtml = `
      <div>Stories verified: ${t.stories_verified} of ${t.stories_total}</div>
      <div>Criteria passed: ${t.criteria_passed} of ${t.criteria_total}</div>
      <div>Points awarded: ${t.points_awarded}</div>
    `;
  } else {
    totalsHtml = emptyState("Not yet calculated — these totals are written by the portal once it has synced this repo. Nothing is computed here locally.");
  }

  const storyCount = (plan.stories || []).length;
  const requirementCount = (plan.requirements || []).length;

  return `
    ${sample ? sampleBanner() : ""}
    <div class="card-grid">
      <a class="card clickable" href="#/knowledgebase">
        <h3>${escapeHtml(plan.project?.name || "")}</h3>
        <p>${escapeHtml(plan.project?.descriptor || "")}</p>
      </a>
      <a class="card clickable" href="#/projectmgmt">
        <h3>Where we are</h3>
        ${termHtml}
      </a>
      <a class="card clickable" href="#/projectmgmt">
        <h3>Totals</h3>
        ${totalsHtml}
      </a>
      <a class="card clickable" href="#/knowledgebase">
        <h3>Scope</h3>
        <div>${storyCount} stories</div>
        <div>${requirementCount} requirements</div>
      </a>
    </div>
  `;
}

// ---- Stub tab (not built yet) ----

function renderStub(label) {
  return `
    ${pauseBanner()}
    <div class="empty-state">
      <strong>${escapeHtml(label)}</strong> — not built yet.<br>
      Say "build the rest" when the Overview tab looks right.
    </div>
  `;
}

// ---- Router ----

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [key, ...rest] = hash.split("/");
  return { key: key || "overview", rest };
}

function render() {
  const { key } = currentRoute();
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

  if (!BUILT_TABS.has(tab.key)) {
    main.innerHTML = renderStub(tab.label);
    return;
  }

  switch (tab.key) {
    case "overview":
      main.innerHTML = renderOverview();
      break;
    default:
      main.innerHTML = renderStub(tab.label);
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
