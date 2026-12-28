const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = {
  books: "M4 4v16M9 4v16M14 5l5-1 3 15-5 1z",
  plus: "M5 12h14M12 5v14",
  pen: "m15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z",
  cards:
    "m5 17-2-1a2 2 0 0 1-1-2L5 4a2 2 0 0 1 2-1l11 3M9 9h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
  upload: "M12 16V4m-5 5 5-5 5 5M4 16v3q0 2 2 2h12q2 0 2-2v-3",
  down: "m6 9 6 6 6-6",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14",
  spark: "M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6M4 3v4M2 5h4",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  close: "M5 5l14 14M19 5 5 19",
  link: "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  diagram: "M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4M5 16v-4h14v4",
  timeline:
    "M5 3v3H2V3zM5 11v3H2v-3zM5 19v3H2v-3zM4 6v5m0 3v5M10 5h11M10 13h8M10 21h11",
  summary: "M4 5h16M4 10h12M4 15h16M4 20h9",
  check: "m4 12 5 5L20 6",
  cloud: "M7 18H6a5 5 0 0 1-1-10 7 7 0 0 1 13 1 5 5 0 0 1 1 10m-11-4 3 3 5-6",
  prev: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  undo: "M9 5 3 11l6 6M4 11h10q7 0 7 9",
  clock: "M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v6l4 2",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z",
};
const icon = (key) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((i) => (i.outerHTML = icon(i.dataset.icon)));

const examples = [
  [
    "The Water Cycle",
    `The water cycle is the continuous movement of water between Earth’s surface and the atmosphere.

Evaporation occurs when the sun heats water in oceans, rivers, and lakes, turning it into water vapor that rises into the air.

Condensation happens as water vapor rises and cools. It changes into tiny water droplets that gather to form clouds.

Precipitation occurs when the droplets in clouds become too heavy and fall to Earth as rain, snow, sleet, or hail.

Collection brings water back to rivers, lakes, and oceans, where the cycle begins again.`,
  ],
  [
    "A Brief History of Flight",
    `In 1783, the Montgolfier brothers’ hot-air balloon carried two people over Paris.
In 1903, the Wright brothers flew a powered airplane at Kitty Hawk.
In 1927, Charles Lindbergh flew solo across the Atlantic without stopping.
In 1961, Yuri Gagarin became the first human to orbit Earth.
In 1969, Neil Armstrong and Buzz Aldrin walked on the Moon.`,
  ],
  [
    "Quantum Computing",
    `Qubits are units of quantum information that can be measured to give a zero or a one.
Superposition describes a quantum state that combines possible outcomes with different amplitudes.
Entanglement means that the joint state of a set of qubits cannot be described by assigning an independent pure state to each qubit.
Interference allows amplitudes to reinforce or cancel each other.
Measurement produces a classical outcome with probabilities determined by the quantum state.`,
  ],
];
function createGuide(title, source) {
  if (source === examples[0][1]) {
    const notes = [
      "Heat from the sun turns liquid water into water vapor, which rises into the atmosphere.",
      "Rising water vapor cools and becomes tiny droplets that gather into clouds.",
      "When droplets get heavy enough, water falls as rain, snow, sleet, or hail.",
      "Water gathers in lakes, rivers, and oceans, where the cycle can start again.",
    ];
    const ideas = source
      .split("\n\n")
      .slice(1)
      .map((text, i) => {
        const start = source.indexOf(text),
          term = text.split(" ")[0];
        return {
          start,
          end: start + text.length,
          term,
          name: term,
          note: notes[i],
        };
      });
    return {
      title: title.trim() || examples[0][0],
      source,
      ideas,
      water: true,
    };
  }
  return Engine.extract(source, title);
}
const key = "folio.v1";
let library = [],
  guide,
  index = 0,
  tab = "diagram",
  diagramMode = null,
  undo,
  timer,
  aiEnabled = false, speechEnabled = false;
let narration, narrationUrl;
try {
  library = JSON.parse(localStorage.getItem(key)) || [];
} catch {}
guide = library[0] || createGuide(...examples[0]);
const modal = $("dialog");
function save() {
  guide.id ||= crypto.randomUUID();
  library = [guide, ...library.filter((g) => g.id !== guide.id)];
  try {
    localStorage.setItem(key, JSON.stringify(library));
    $("#status").innerHTML = icon("cloud") + "Saved on this device";
  } catch {
    $("#status").textContent = "Session only · Export to keep your work";
  }
}
function toast(msg) {
  if (modal.open) {
    modal.querySelector(".error").textContent = msg;
    return;
  }
  clearTimeout(timer);
  $("#toast").textContent = msg;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 3000);
}
function openGuide(g) {
  guide = g;
  index = 0;
  undo = null;
  diagramMode = null;
  tab = g.ideas.every((x) => x.date) ? "timeline" : "diagram";
  modal.close();
  save();
  render();
}
const colors = [
  "#d97719",
  "#4579ce",
  "#795bc2",
  "#21866c",
  "#c05378",
  "#257e9c",
  "#a26c31",
  "#5963ad",
];
const tint = (i) => `style="--tone:${colors[i]}"`;
const badge = (i) => `<b class="num">${i + 1}</b>`;
function renderSource() {
  let html = "",
    pos = 0;
  const items = guide.ideas
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => a.start - b.start);
  for (const { start, end, term, i } of items) {
    const passage = guide.source.slice(start, end);
    const at = passage.indexOf(term);
    const linked =
      at < 0
        ? esc(passage)
        : esc(passage.slice(0, at)) +
          `<mark>${esc(term)}</mark>` +
          esc(passage.slice(at + term.length));
    html +=
      esc(guide.source.slice(pos, start)) +
      `<span role="button" tabindex="0" data-select="${i}" ${tint(i)}>${linked}</span>`;
    pos = end;
  }
  $("#source").innerHTML = html + esc(guide.source.slice(pos));
  const count = guide.source.trim().split(/\s+/).length;
  $("#meta").innerHTML =
    `${count} word${count === 1 ? "" : "s"} <span>·</span> ${icon("clock")} ${Math.ceil(count / 200)} min read${guide.ai ? " · AI notes" : ""}`;
}
function snippet(text, max = 64) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.55 ? cut.slice(0, at) : cut).replace(/[,:;.\-—]+$/, "") + "…";
}
function diagram() {
  if (guide.water) {
    const labels = guide.ideas
      .map(
        (x, i) =>
          `<button data-select="${i}" ${tint(i)} title="${esc(x.name)}">${badge(i)}<span>${esc(x.name)}</span></button>`,
      )
      .join("");
    return `<div class="scene">
    <img src="assets/water-atlas.webp" alt="Sun over a lake, clouds forming, rain over mountains and a river returning to the lake.">
    <svg viewBox="0 0 800 400" aria-hidden="true">
    <defs><marker id="tip" markerWidth="5" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0 0 4 3 0 6" fill="none" stroke="white" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/></marker></defs>
    <g fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 10" marker-end="url(#tip)">
    <path d="M147 286Q122 258 134 220"/><path d="M162 160Q190 102 259 88"/>
    <path d="M459 78Q529 60 592 105"/><path d="M625 187Q618 245 556 274"/>
    <path d="M531 288Q511 305 468 314"/><path d="M301 328Q233 332 195 304"/>
    </g></svg>${labels}</div>`;
  }
  const auto = Engine.detectDiagram(guide.source, guide.ideas, false);
  const modes = guide.ideas.length >= 3 ? ["flow", "cycle", "concept"] : guide.ideas.length >= 2 ? ["flow", "concept"] : ["concept"];
  const kind = diagramMode && modes.includes(diagramMode) ? diagramMode : auto.kind;
  const effectiveKind = kind === "timeline" ? "timeline" : kind;
  const manual = diagramMode && diagramMode !== auto.kind && !(auto.kind === "timeline" && diagramMode === "flow");
  const isDirected = effectiveKind === "flow" || effectiveKind === "timeline" || effectiveKind === "cycle";
  const layout = Engine.layoutDiagram(effectiveKind, guide.ideas, 800, 360);
  const pctX = (x) => ((x / 800) * 100).toFixed(2) + "%";
  const pctY = (y) => ((y / 360) * 100).toFixed(2) + "%";
  const pctW = (w) => ((w / 800) * 100).toFixed(2) + "%";
  const modeLabel = manual && isDirected
    ? `Reading order · ${kind === "flow" ? "flow view" : "cycle view"}`
    : kind === "concept"
      ? "Concept map"
      : auto.label;
  const metaCount = `${guide.ideas.length} ${guide.ideas.length === 1 ? "idea" : kind === "flow" ? "steps" : kind === "cycle" ? "stages" : kind === "timeline" ? "events" : "topics"}`;
  const toggleHtml =
    modes.length > 1
      ? `<div class="dmodes" role="group" aria-label="Diagram layout">${modes
          .map((m) => {
            const active = kind === m || (kind === "timeline" && m === "flow");
            const text = m === "flow" ? "Flow" : m === "cycle" ? "Cycle" : "Map";
            return `<button type="button" data-dmode="${m}" aria-pressed="${active}">${text}</button>`;
          })
          .join("")}</div>`
      : "";
  const arrows = layout.edges
    .map((e) => {
      const tone = colors[(e.to >= 0 ? e.to : e.from) % colors.length];
      const dashed = manual && isDirected ? ' stroke-dasharray="6 5"' : "";
      const marker = isDirected ? ` marker-end="url(#darrow-${e.to >= 0 ? e.to : 0})"` : "";
      const cls = isDirected ? "dedge directed" : "dedge branch";
      return `<path class="${cls}" data-from="${e.from}" data-to="${e.to}" d="${e.d}" stroke="${isDirected ? "#9c88c9" : tone}"${dashed}${marker}/>`;
    })
    .join("");
  const markers = isDirected
    ? guide.ideas
        .map(
          (_, i) =>
            `<marker id="darrow-${i}" markerWidth="6.5" markerHeight="6.5" refX="5.2" refY="3.25" orient="auto"><path d="M1 1 L5.5 3.25 L1 5.5" fill="none" stroke="${colors[i % colors.length]}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>`,
        )
        .join("")
    : "";
  const ringGuide =
    effectiveKind === "cycle"
      ? `<ellipse class="dring" cx="400" cy="180" rx="${guide.ideas.length <= 4 ? 248 : 284}" ry="${guide.ideas.length <= 4 ? 108 : 114}" />`
      : "";
  const rootHtml = layout.root
    ? `<div class="droot" style="left:${pctX(layout.root.x)};top:${pctY(layout.root.y)};width:${pctW(layout.root.w)}"><strong>${esc(guide.title)}</strong><span>${metaCount}</span></div>`
    : layout.center
      ? `<div class="dcenter" style="left:${pctX(layout.center.x)};top:${pctY(layout.center.y)}"><strong>${esc(snippet(guide.title, 34))}</strong><span>${manual ? "Reading order" : "Cycle"}</span></div>`
      : "";
  const nodesHtml = layout.nodes
    .map((pos) => {
      const x = guide.ideas[pos.i];
      const showSnippet =
        effectiveKind === "cycle"
          ? guide.ideas.length <= 4
          : true;
      const snipLen = effectiveKind === "flow" || effectiveKind === "timeline"
        ? (guide.ideas.length === 1 ? 110 : guide.ideas.length === 2 ? 96 : guide.ideas.length === 3 ? 68 : 48)
        : (pos.compact ? 40 : 52);
      const dateTag = effectiveKind === "timeline" && x.date ? `<small class="ddate">${esc(x.date)}</small>` : "";
      const editedDot = x.edited ? `<small class="dedit">Edited</small>` : "";
      return `<button class="dnode${pos.compact ? " compact" : ""}" data-select="${pos.i}" style="--tone:${colors[pos.i % colors.length]};left:${pctX(pos.x)};top:${pctY(pos.y)};width:${pctW(pos.w)}" title="${esc(x.name)}">
        <span class="dhead">${badge(pos.i)}${dateTag}<strong>${esc(x.name)}</strong>${editedDot}</span>
        ${showSnippet ? `<span class="dsnippet">${esc(snippet(x.note, snipLen))}</span>` : ""}
      </button>`;
    })
    .join("");
  const mobileFlow = isDirected ? "is-seq" : "is-map";
  return `<div class="diagram-wrap ${mobileFlow} kind-${effectiveKind}">
    <div class="diagram-bar">
      <span class="dlabel">${esc(modeLabel)} <span>· ${metaCount}</span></span>
      ${toggleHtml}
    </div>
    <div class="diagram-canvas">
      <svg class="dlines" viewBox="0 0 800 360" aria-hidden="true">
        <defs>${markers}</defs>
        ${ringGuide}
        ${arrows}
      </svg>
      ${rootHtml}
      ${nodesHtml}
    </div>
  </div>`;
}
const summaryStop = new Set(
  "a an the of in at on out to from with and or as it its their his her them by is are was were can has had have this that these those for when during then next first second third finally also which into through they he she we you be been become becomes called known process important part one some most many does do there here how what why where often may will uses use about between over after before each more less other only very such than both all any not but if so happens happen occurs occur turns turn makes make brings bring starts start begins begin forms form gets get change changes gather fall back".split(
    " ",
  ),
);
function extractKeyTerms(passage, excludeName) {
  const skip = new Set(
    String(excludeName || "")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [],
  );
  const seen = new Set();
  const out = [];
  for (const m of passage.matchAll(/[\p{L}][\p{L}\p{N}-]{3,}/gu)) {
    const raw = m[0];
    const key = raw.toLowerCase();
    if (summaryStop.has(key) || skip.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(raw);
    if (out.length >= 4) break;
  }
  return out;
}
function normText(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function findIntroOverview() {
  const firstStart = Math.min(...guide.ideas.map((x) => x.start));
  if (firstStart <= 12) return "";
  const rawLead = guide.source.slice(0, firstStart).trim();
  const lines = rawLead.split(/\r?\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1 && lines[0].toLowerCase() === guide.title.toLowerCase()) {
    lines.shift();
  }
  const lead = lines.join(" ").replace(/\s+/g, " ").trim();
  return lead.length >= 30 && lead.length <= 280 ? lead : "";
}
function findNeighborContext(idea) {
  const after = guide.source.slice(idea.end);
  const nextStart = guide.ideas.reduce(
    (min, other) => (other.start > idea.end && other.start < min ? other.start : min),
    guide.source.length,
  );
  const gap = after.slice(0, nextStart - idea.end).trim();
  if (!gap || gap.length < 20) return "";
  const firstChunk = gap.split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
  return firstChunk.length >= 20 && firstChunk.length <= 220 ? firstChunk : "";
}
function renderSummary() {
  const count = guide.source.trim().split(/\s+/).length;
  const mins = Math.max(1, Math.ceil(count / 200));
  const dates = guide.ideas.map((x) => x.date).filter(Boolean).map(Number);
  const span =
    dates.length >= 2 && dates.length === guide.ideas.length
      ? `${Math.min(...dates)}–${Math.max(...dates)}`
      : "";
  const namesList = guide.ideas.map((x) => x.name);
  const intro =
    findIntroOverview() ||
    `Key sections covered: ${
      namesList.length <= 2
        ? namesList.join(" and ")
        : `${namesList.slice(0, -1).join(", ")}, and ${namesList.at(-1)}`
    }.`;
  const cards = guide.ideas
    .map((x, i) => {
      const passage = guide.source.slice(x.start, x.end).replace(/\s+/g, " ").trim();
      const noteNorm = normText(x.note);
      const passageNorm = normText(passage);
      const showLessonText =
        passageNorm &&
        passageNorm !== noteNorm &&
        !noteNorm.includes(passageNorm) &&
        passage.length <= 360;
      const neighbor = !showLessonText ? findNeighborContext(x) : "";
      const terms = extractKeyTerms(passage, x.name);
      const tag = x.edited
        ? `<small class="sum-tag edited">Edited</small>`
        : x.verification === "nli"
          ? `<small class="sum-tag checked">Source checked</small>`
          : x.verification === "extractive"
            ? `<small class="sum-tag checked">Original wording</small>`
            : "";
      return `<button class="sum-card" data-select="${i}" ${tint(i)}>
        <div class="sum-head">${badge(i)}<strong>${esc(x.name)}</strong>${x.date ? `<small class="ddate">${esc(x.date)}</small>` : ""}${tag}</div>
        <p class="sum-note">${esc(x.note)}</p>
        ${
          showLessonText
            ? `<div class="sum-extra"><b>From the lesson:</b> ${esc(passage)}</div>`
            : neighbor
              ? `<div class="sum-extra"><b>More context:</b> ${esc(neighbor)}</div>`
              : ""
        }
        ${terms.length ? `<div class="sum-terms">${terms.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
      </button>`;
    })
    .join("");
  const chips = guide.ideas
    .map(
      (x, i) =>
        `<button type="button" class="sum-chip" data-select="${i}" ${tint(i)}>${badge(i)}<span>${esc(x.name)}</span></button>`,
    )
    .join("");
  return `<div class="summary-sheet">
    <div class="sum-overview">
      <div class="sum-meta"><span>Study summary</span><span>${guide.ideas.length} key idea${guide.ideas.length === 1 ? "" : "s"}</span><span>${count.toLocaleString()} words</span><span>${mins} min read</span>${span ? `<span>${span}</span>` : ""}</div>
      <p>${esc(intro)}</p>
    </div>
    <div class="sum-list">${cards}</div>
    <div class="sum-takeaways"><small>Quick jump</small><div>${chips}</div></div>
  </div>`;
}
function renderView() {
  $("#tabs").innerHTML = ["diagram", "timeline", "summary"]
    .map(
      (t) =>
        `<button data-tab="${t}" aria-pressed="${tab === t}">${icon(t)}${t[0].toUpperCase() + t.slice(1)}</button>`,
    )
    .join("");
  $("#view").innerHTML =
    tab === "diagram"
      ? diagram()
      : tab === "summary"
        ? renderSummary()
        : `<div class="timeline">` +
          guide.ideas
            .map(
              (x, i) => `
    <button data-select="${i}" ${tint(i)}>${badge(i)}
    <span>${x.date ? `<small>${esc(x.date)}</small>` : ""}<strong>${esc(x.name)}</strong>${x.edited ? " <small>Edited</small>" : ""}
    <span class="note">${esc(x.note)}</span></span></button>`,
            )
            .join("") +
          "</div>";
}
function detail() {
  const idea = guide.ideas[index];
  $("#details").innerHTML = `<div class="detailtop" ${tint(index)}>
    ${badge(index)}<h3>${esc(idea.name)}</h3>${idea.edited ? "<small>Edited</small>" : idea.verification === "nli" ? '<small class="checked" title="The model found support in the linked lesson passage.">Source checked</small>' : idea.verification === "extractive" ? '<small class="checked">Original wording</small>' : ""}
    <div class="actions">${undo ? `<button data-do="undo" title="Undo edit" aria-label="Undo edit">${icon("undo")}</button>` : ""}
    ${"speechSynthesis" in window || speechEnabled ? '<button data-do="listen">Listen</button>' : ""}
    <button data-do="edit">${icon("pen")}Edit note</button></div></div>
    <p>${esc(idea.note)}</p>
    <button class="source-jump" data-do="evidence">${icon("link")} Show source passage</button>
    ${
      guide.ideas.length > 1
        ? `<div class="stepper"><button data-do="prev" aria-label="Previous idea">${icon("prev")}</button>
      ${guide.ideas.map((x, i) => `<button data-select="${i}" aria-label="Idea ${i + 1}"></button>`).join("")}
      <button data-do="next" aria-label="Next idea">${icon("next")}</button></div>`
        : ""
    }`;
}
function select(i, from) {
  index = (i + guide.ideas.length) % guide.ideas.length;
  detail();
  document.querySelectorAll("[data-select]").forEach((el) => {
    el.setAttribute("aria-pressed", Number(el.dataset.select) === index);
  });
  document.querySelectorAll(".dedge").forEach((edge) => {
    const from = Number(edge.dataset.from);
    const to = Number(edge.dataset.to);
    const hit = from === index || to === index;
    edge.classList.toggle("active", hit);
    edge.classList.toggle("dim", !hit);
  });
  for (const panel of ["#source", "#view"]) {
    const parent = $(panel),
      item = parent.querySelector("[aria-pressed=true]");
    if (!item || item === from) continue;
    const r = item.getBoundingClientRect(),
      box = parent.getBoundingClientRect();
    if (r.top < box.top || r.bottom > box.bottom)
      parent.scrollTop += r.top - box.top - 16;
  }
  if (from?.closest("#source") && matchMedia("(max-width: 740px)").matches)
    $("#guide").scrollIntoView({ block: "start" });
}
function render() {
  $("h1").textContent = guide.title;
  document.title = guide.title + " · Folio";
  renderSource();
  renderView();
  select(index);
  if (index === 0 && !guide.ideas[0].date) $("#source").scrollTop = 0;
}
function dialog(title, body, submit, handler) {
  modal.innerHTML = `<form><div class="modalhead"><h2 id="dialogTitle">${esc(title)}</h2><button type="button" data-do="close" aria-label="Close">${icon("close")}</button></div>
    ${body}<div class="error" role="alert"></div>
    ${submit ? `<div class="formactions"><button type="button" data-do="close">Cancel</button><button class="primary" type="submit">${submit}</button></div>` : ""}</form>`;
  modal.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    if (!handler) return;
    const form = e.target;
    try {
      await handler(Object.fromEntries(new FormData(form)), form);
    } catch (err) {
      form.querySelector(".error").textContent = err.message;
    }
  };
  modal.showModal();
}
const titleField = (t) =>
  `<label>Lesson title<input name="title" maxlength="100" placeholder="Optional" value="${esc(t)}"></label>`;
function generationMode() {
  if (aiEnabled) return '<label class="ai"><input type="checkbox" name="ai" checked><span><strong>AI guide</strong><small>Sends the lesson to Gemini and checks each note against its source.</small></span></label>';
  if (location.hostname === "folio-study-guide.onrender.com")
    return '<small>For hosted AI and audio, <a href="https://folio-study-guide-ai.onrender.com">open Folio AI</a>.</small>';
  return "";
}
const MAX_CHARS = 24000;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
let pdfjsPromise;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("./assets/pdf/pdf.min.mjs")
      .then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = new URL(
          "assets/pdf/pdf.worker.min.mjs",
          document.baseURI,
        ).href;
        return lib;
      })
      .catch((error) => {
        pdfjsPromise = null;
        throw error;
      });
  }
  return pdfjsPromise;
}
function cleanPdfTitle(raw, filename) {
  const meta = String(raw || "").replace(/\s+/g, " ").trim();
  if (
    meta.length >= 2 &&
    meta.length <= 100 &&
    !/^(untitled|document|microsoft word|\(anonymous\))/i.test(meta) &&
    !/\.(pdf|docx?|pptx?)$/i.test(meta)
  ) {
    return meta;
  }
  return String(filename || "")
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}
function joinPdfPageItems(items) {
  const lines = [];
  for (const item of items) {
    if (!item || typeof item.str !== "string" || !item.str.trim()) continue;
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    const h = Math.abs(item.height || item.transform?.[3] || 12) || 12;
    let line = lines.find((l) => Math.abs(l.y - y) <= Math.max(3, Math.min(l.h, h) * 0.35));
    if (!line) {
      line = { y, h, parts: [] };
      lines.push(line);
    }
    line.h = Math.max(line.h, h);
    line.parts.push({ x, text: item.str });
  }
  lines.sort((a, b) => b.y - a.y);
  const rows = lines
    .map((line) => {
      line.parts.sort((a, b) => a.x - b.x);
      const text = line.parts
        .map((p) => p.text)
        .join(" ")
        .replace(/\s+([,.;:!?])/g, "$1")
        .replace(/\s{2,}/g, " ")
        .trim();
      return { y: line.y, h: line.h, text };
    })
    .filter((r) => r.text);
  if (!rows.length) return "";
  const gaps = [];
  for (let i = 1; i < rows.length; i++) {
    const g = rows[i - 1].y - rows[i].y;
    if (g > 0) gaps.push(g);
  }
  gaps.sort((a, b) => a - b);
  const typical = gaps.length ? gaps[Math.floor(gaps.length / 2)] : rows[0].h * 1.25;
  const listStart = /^(?:[-*•▪◦]\s+|\d{1,2}[.)]\s+)/;
  let out = rows[0].text;
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const curr = rows[i];
    const gap = prev.y - curr.y;
    const isPara = gap > Math.max(typical * 1.38, prev.h * 1.85);
    const isList = listStart.test(curr.text);
    const isHeading =
      prev.text.length < 52 &&
      !/[.!?;:,]$/.test(prev.text) &&
      (gap > typical * 1.15 || curr.h < prev.h * 0.9);
    if (isPara || isHeading) {
      out += "\n\n" + curr.text;
    } else if (isList) {
      out += "\n" + curr.text;
    } else if (/[a-zA-Z]-$/.test(prev.text) && /^[a-z]/.test(curr.text)) {
      out = out.slice(0, -1) + curr.text;
    } else {
      out += " " + curr.text;
    }
  }
  return out;
}
function trimToBoundary(text, max) {
  if (text.length <= max) return text;
  const slice = text.slice(0, max);
  const para = slice.lastIndexOf("\n\n");
  if (para > max * 0.65) return slice.slice(0, para).trim();
  const sent = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (sent > max * 0.65) return slice.slice(0, sent + 1).trim();
  const space = slice.lastIndexOf(" ");
  return (space > max * 0.8 ? slice.slice(0, space) : slice).trim();
}
async function extractPdfText(file, onProgress) {
  if (file.size > MAX_PDF_BYTES) throw Error("Choose a PDF under 10 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const headerLen = Math.min(bytes.length, 1024);
  const header = new TextDecoder("latin1").decode(bytes.subarray(0, headerLen));
  if (!header.includes("%PDF-")) throw Error("That file does not look like a valid PDF.");
  onProgress?.("Loading PDF reader…");
  const pdfjs = await loadPdfjs();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: bytes }).promise;
    const meta = await doc.getMetadata().catch(() => null);
    const title = cleanPdfTitle(meta?.info?.Title, file.name);
    const totalPages = doc.numPages;
    const chunks = [];
    let length = 0;
    let pagesRead = 0;
    let truncated = false;
    for (let p = 1; p <= totalPages; p++) {
      onProgress?.(`Reading page ${p} of ${totalPages}…`);
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const pageText = joinPdfPageItems(content.items);
      if (pageText) {
        chunks.push(pageText);
        length += pageText.length + (chunks.length > 1 ? 2 : 0);
      }
      pagesRead = p;
      page.cleanup?.();
      if (length >= MAX_CHARS) {
        truncated = p < totalPages || length > MAX_CHARS;
        break;
      }
    }
    const joined = chunks.join("\n\n").trim();
    if (!joined) {
      throw Error("No readable text found in this PDF (it may be scanned images). Paste the text instead.");
    }
    const text = truncated ? trimToBoundary(joined, MAX_CHARS) : joined;
    return { text, title, pagesRead, totalPages, truncated };
  } catch (error) {
    if (error?.name === "PasswordException") {
      throw Error("This PDF is password-protected. Unlock it or paste the text.");
    }
    if (error?.name === "InvalidPDFException" || error?.name === "FormatError") {
      throw Error("Could not read that PDF. Try another file or paste the text.");
    }
    throw error instanceof Error && error.message
      ? error
      : Error("Could not read that PDF. Try another file or paste the text.");
  } finally {
    await doc?.destroy?.();
  }
}
function compose(editing) {
  dialog(
    editing ? "Edit original lesson" : "New lesson",
    `
    ${titleField(editing ? guide.title : "")}
    <div class="dropzone" id="dropzone">
      <label class="dropbtn">${icon("upload")}<span><strong>Drop a PDF, .txt, or .md file</strong><small>or click to choose from your device · PDFs up to 10 MB</small></span><input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain"></label>
      <span id="file-status" role="status" aria-live="polite"></span>
    </div>
    <label>Lesson text<textarea name="lesson" required maxlength="24000" rows="8" placeholder="Paste your lesson here, or drop a PDF above…">${editing ? esc(guide.source) : ""}</textarea></label>
    <div class="fileline"><span>Extracted text stays editable before you generate.</span><span id="count"></span></div>
    <div id="generation-mode">${generationMode()}</div>
    ${
      editing
        ? "<small>Regenerating creates a new guide. The previous version stays in My guides.</small>"
        : `<div class="examples">Try an example${examples.map(([name], i) => `<button type="button" data-example="${i}">${esc(name)}</button>`).join("")}</div>`
    }
  `,
    "Generate guide",
    async ({ title, lesson, ai }, form) => {
      if (form.dataset.reading === "true") throw Error("Wait for the file to finish loading.");
      let g = createGuide(title, lesson);
      if (ai) {
        const submit = form.querySelector("[type=submit]");
        submit.disabled = true;
        submit.textContent = "Generating…";
        try {
          const res = await fetch("/api/guide", {
            method: "POST",
            headers: { "Content-Type": "application/json"
 },
            body: JSON.stringify({ text: lesson }),
            signal: AbortSignal.timeout(115000),
          });

          if (res.status === 429) throw Error((await res.json()).error || "Folio AI is busy. Try again in a moment.");
          if (!res.ok) throw Error("AI generation failed. Retry, or turn off AI to generate locally.");
          const { items } = await res.json();
          g = { title: g.title, source: lesson, ideas: items, ai: true };

        } catch (error) {
          if (!form.isConnected || !modal.open) return;
          submit.disabled = false;
          submit.textContent = "Generate guide";
          throw Error(error.name === "TimeoutError" ? "AI generation timed out. Try again." : error.message);
        }
        if (!form.isConnected || !modal.open) return;
      }
      openGuide(g);
    },
  );
  const form = modal.querySelector("form");
  const titleInput = modal.querySelector("[name=title]");
  const area = modal.querySelector("textarea");
  const zone = modal.querySelector("#dropzone");
  const fileInput = modal.querySelector("[type=file]");
  const fileStatus = modal.querySelector("#file-status");
  const errBox = modal.querySelector(".error");
  const submitBtn = modal.querySelector("[type=submit]");
  let dragDepth = 0;

  area.oninput = () =>
    ($("#count").textContent =
      area.value.length.toLocaleString() + " / 24,000");
  area.oninput();

  async function importFile(file) {
    if (!file) return;
    errBox.textContent = "";
    fileStatus.textContent = "";
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const isText =
      file.type.startsWith("text/") || /\.(?:txt|md|markdown)$/i.test(file.name);
    if (!isPdf && !isText) {
      errBox.textContent = "Choose a PDF, .txt, or .md file.";
      return;
    }
    form.dataset.reading = "true";
    submitBtn.disabled = true;
    zone.classList.add("busy");
    try {
      if (isPdf) {
        const result = await extractPdfText(file, (msg) => {
          if (form.isConnected && modal.open) fileStatus.textContent = msg;
        });
        if (!form.isConnected || !modal.open) return;
        area.value = result.text;
        if (!titleInput.value.trim() && result.title) titleInput.value = result.title;
        area.oninput();
        const words = result.text.trim().split(/\s+/).length;
        const pageNote = result.truncated
          ? `Loaded first ${result.text.length.toLocaleString()} chars (pages 1–${result.pagesRead} of ${result.totalPages}). Review before generating.`
          : `Imported ${result.totalPages} page${result.totalPages === 1 ? "" : "s"} · ${words.toLocaleString()} words`;
        fileStatus.textContent = pageNote;
      } else {
        if (file.size > 96000) throw Error("Choose a text file under 24,000 characters.");
        const text = await file.text();
        if (text.length > MAX_CHARS) throw Error("Choose a text file under 24,000 characters.");
        if (!text.trim()) throw Error("That file is empty.");
        if (!form.isConnected || !modal.open) return;
        area.value = text;
        if (!titleInput.value.trim()) {
          titleInput.value = file.name.replace(/\.(?:txt|md|markdown)$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 100);
        }
        area.oninput();
        fileStatus.textContent = `Imported ${file.name} · ${text.trim().split(/\s+/).length.toLocaleString()} words`;
      }
    } catch (error) {
      if (!form.isConnected || !modal.open) return;
      fileStatus.textContent = "";
      errBox.textContent = error instanceof Error ? error.message : "Could not read that file.";
    } finally {
      if (form.isConnected) {
        delete form.dataset.reading;
        submitBtn.disabled = false;
        zone.classList.remove("busy");
        fileInput.value = "";
      }
    }
  }

  fileInput.onchange = (e) => void importFile(e.target.files?.[0]);
  form.addEventListener("dragenter", (e) => {
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    dragDepth++;
    zone.classList.add("drag");
  });
  form.addEventListener("dragover", (e) => {
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    zone.classList.add("drag");
  });
  form.addEventListener("dragleave", (e) => {
    if (!e.dataTransfer?.types?.includes("Files")) return;
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) zone.classList.remove("drag");
  });
  form.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    dragDepth = 0;
    zone.classList.remove("drag");
    void importFile(e.dataTransfer.files[0]);
  });
}
function editIdea() {
  const x = guide.ideas[index];
  dialog(
    "Edit study guide",
    `<label>Label<input name="name" required maxlength="48" value="${esc(x.name)}"></label>
    <label>Explanation<textarea rows="4" name="note" required>${esc(x.note)}</textarea></label>
    <small>Original passage</small><blockquote>${esc(guide.source.slice(x.start, x.end))}</blockquote>`,
    "Save changes",
    ({ name, note }) => {
      if (!name.trim() || !note.trim())
        throw Error("Fill in the label and explanation.");
      undo = { index, idea: x };
      guide.ideas[index] = {
        ...x,
        name: name.trim(),
        note: note.trim(),
        edited: true,
      };
      modal.close();
      save();
      renderView();
      select(index);
      toast("Study guide updated");
    },
  );
}
function practice(
  queue = guide.ideas.map((_, i) => i),
  missed = [],
  pos = 0,
  reveal = false,
) {
  if (pos === queue.length) {
    dialog(
      "Round complete",
      `<p>You remembered ${queue.length - missed.length} of ${queue.length} ideas.</p>`,
      missed.length ? "Retry missed cards" : "Practice again",
      () => practice(missed.length ? missed : queue),
    );
    return;
  }
  const idea = guide.ideas[queue[pos]];
  dialog(
    "Practice",
    `<small>Card ${pos + 1} of ${queue.length}</small>
    <div class="card" ${tint(queue[pos])}><small>Explain in your own words</small><h3>${esc(idea.name)}</h3>
    ${reveal ? `<p>${esc(idea.note)}</p><details><summary>Check original passage</summary><blockquote>${esc(guide.source.slice(idea.start, idea.end))}</blockquote></details>` : ""}</div>
    ${reveal ? `<div class="formactions"><button class="outline" type="button" id="retry">Study again</button><button class="primary" type="button" id="knew">${icon("check")}Got it</button></div>` : ""}`,
    reveal ? null : "Reveal answer",
    () => practice(queue, missed, pos, true),
  );
  if (reveal) {
    $("#retry").onclick = () =>
      practice(queue, [...missed, queue[pos]], pos + 1);
    $("#knew").onclick = () => practice(queue, missed, pos + 1);
  }
}
function exportGuide() {
  dialog(
    "Export guide",
    `<div class="list"><button type="button" data-do="print">${icon("print")} Print or save as PDF</button>
    <button type="button" data-do="text">${icon("download")} Download text file</button></div>`,
  );
}
function download() {
  const content = [
    guide.title,
    ...guide.ideas.map(
      (x, i) =>
        `${i + 1}. ${x.name}${x.edited ? " (edited)" : ""}\n${x.note}\nOriginal passage — ${guide.source.slice(x.start, x.end)}`,
    ),
    "Original lesson",
    guide.source,
  ].join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  a.download = guide.title.replace(/[^\p{L}\p{N} -]/gu, "_") + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  modal.close();
}
function expand() {
  const on = document.body.classList.toggle("expanded");
  const btn = $("[data-do=expand]");
  btn.innerHTML = icon(on ? "close" : "expand");
  btn.title = on ? "Exit expanded view" : "Expand guide";
  btn.setAttribute("aria-label", btn.title);
}
function speakLocally(text) {
  if (!("speechSynthesis" in window)) return toast("Speech is unavailable in this browser.");
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}
function stopNarration() {
  if (narration) {
    narration.pause();
    narration = null;
  }
  if (narrationUrl) {
    URL.revokeObjectURL(narrationUrl);
    narrationUrl = null;
  }
}
modal.addEventListener("close", stopNarration);
function listen() {
  stopNarration();
  const idea = guide.ideas[index];
  const text = idea.name + ". " + idea.note;
  if (!speechEnabled || text.length > 800) return speakLocally(text);
  dialog("Listen to this idea", `<blockquote>${esc(idea.note)}</blockquote>`, "Generate audio", async (_, form) => {
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    button.textContent = "Generating audio…";
    try {
      const response = await fetch("/api/speech", {
        method: "POST", headers: { "Content-Type": "application/json"
 },
        body: JSON.stringify({ text }), signal: AbortSignal.timeout(25000),
      });

      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!form.isConnected || !modal.open) return;

      narrationUrl = URL.createObjectURL(blob);
      narration = new Audio(narrationUrl);
      narration.controls = true;
      narration.setAttribute("aria-label", "Study note narration");
      button.replaceWith(narration);
    } catch {
      if (!form.isConnected || !modal.open) return;
      modal.close();
      speakLocally(text);
      toast("Hosted speech unavailable. Using browser speech.");
    }
  });
}
const actions = {
  listen,
  evidence: () => {
    const passage = $("#source").querySelector('[aria-pressed="true"]');
    passage?.scrollIntoView({ block: "nearest" });
    passage?.focus({ preventScroll: true });
  },
  new: () => compose(false),
  source: () => compose(true),
  edit: editIdea,
  close: () => modal.close(),
  prev: () => select(index - 1),
  next: () => select(index + 1),
  rename: () =>
    dialog(
      "Rename guide",
      titleField(guide.title),
      "Save changes",
      ({ title }) => {
        if (!title.trim()) throw Error("Enter a title.");
        guide.title = title.trim();
        modal.close();
        save();
        render();
      },
    ),
  library: () =>
    dialog(
      "My guides",
      `<div class="list">${library.map((g, i) => `<button type="button" data-guide="${i}">${icon("book")}<span>${esc(g.title)}<small>${g.ideas.length} ideas · ${esc(g.source.slice(0, 56))}…</small></span>${g === guide ? icon("check") : ""}</button>`).join("")}</div><button class="primary" type="button" data-do="new">New lesson</button>`,
    ),
  undo: () => {
    guide.ideas[undo.index] = undo.idea;
    index = undo.index;
    undo = null;
    save();
    renderView();
    select(index);
    toast("Edit undone");
  },
  practice: () => practice(),
  export: exportGuide,
  text: download,
  print: () => {
    modal.close();
    const old = tab;
    tab = "summary";
    renderView();
    select(index);
    const restore = () => {
      tab = old;
      renderView();
      select(index);
    };
    window.addEventListener("afterprint", restore, { once: true });
    window.print();
  },
  expand,
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("button,[data-select]");
  if (!el) return;
  const d = el.dataset;
  if (d.do) actions[d.do]();
  else if (d.tab) {
    tab = d.tab;
    renderView();
    select(index);
    $("#tabs [aria-pressed=true]").focus({ preventScroll: true });
  } else if (d.dmode !== undefined) {
    diagramMode = d.dmode;
    renderView();
    select(index);
    const focused = $(`[data-dmode="${d.dmode}"]`);
    focused?.focus({ preventScroll: true });
  } else if (d.select !== undefined) select(Number(d.select), el);
  else if (d.guide !== undefined) openGuide(library[d.guide]);
  else if (d.example !== undefined) {
    const [title, source] = examples[d.example];
    modal.querySelector("[name=title]").value = title;
    modal.querySelector("textarea").value = source;
    modal.querySelector("textarea").oninput();
  }
});
document.addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (e.key === "Escape" && document.body.classList.contains("expanded"))
    expand();
  if (["Enter", " "].includes(e.key) && e.target.matches("#source span")) {
    e.preventDefault();
    e.target.click();
  }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft")
    select(index + (e.key === "ArrowRight" ? 1 : -1));
});
if (location.protocol.startsWith("http"))
  fetch("/api/config")
    .then((r) => r.json())
    .then((config) => {
      aiEnabled = config.enabled;
      speechEnabled = config.speech;

      detail();
      const mode = modal.querySelector("#generation-mode");
      if (modal.open && mode) mode.innerHTML = generationMode();
    })
    .catch(() => {});
save();
render();

