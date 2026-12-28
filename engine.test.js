const { test } = require("node:test");
const assert = require("node:assert/strict");
const { extract, applyAI, year, detectDiagram, layoutDiagram } = require("./engine");

test("sorting the timeline preserves evidence offsets and the complete original", () => {
  const source =
    "Flight\r\nIn 1961, Yuri Gagarin orbited Earth.\r\nIn 1903, the Wright brothers flew a plane.";
  const guide = extract(source);
  assert.equal(guide.title, "Flight");
  assert.equal(guide.source, source);
  assert.deepEqual(
    guide.ideas.map((x) => x.date),
    ["1903", "1961"],
  );
  assert.equal(
    source.slice(guide.ideas[0].start, guide.ideas[0].end),
    "In 1903, the Wright brothers flew a plane.",
  );
});
test("numbered lines and multiword terms work without headings", () => {
  const source =
    "1. The cell membrane controls what enters the cell.\n2. Ribosomes make proteins.";
  assert.deepEqual(
    extract(source).ideas.map((x) => x.name),
    ["Cell membrane", "Ribosomes"],
  );
});
test("covers both ends of a long lesson and anchors every term", () => {
  const source = Array.from(
    { length: 40 },
    (_, i) => "Section " + i + " is about topic " + i + ".",
  ).join("\n");
  const { ideas } = extract(source);
  assert.equal(ideas.length, 8);
  assert.ok(ideas[0].start < source.indexOf("Section 5 "));
  assert.ok(ideas.at(-1).start >= source.indexOf("Section 35 "));
  for (const x of ideas)
    assert.ok(source.slice(x.start, x.end).includes(x.term));
});
test("one sentence, Unicode, duplicate lines and punctuation-only input", () => {
  const source =
    "🌿 Chlorophyll absorbs light & helps plants.\n🌿 Chlorophyll absorbs light & helps plants.";
  assert.equal(extract(source).ideas.length, 1);
  assert.equal(extract("光合作用。").ideas.length, 1);
  assert.throws(() => extract(" ...   "));
});
test("rejects broken AI responses without changing the original", () => {
  const g = extract("Heat moves from warmer to cooler objects.");
  const before = structuredClone(g);
  assert.throws(() => applyAI(g, []));
  assert.throws(() => applyAI(g, [{ term: "Cold", note: "Unrelated" }]));
  const edited = applyAI(g, [
    { term: "Heat", note: "Heat flows toward cooler objects." },
  ]);
  assert.equal(edited.ideas[0].note, "Heat flows toward cooler objects.");
  assert.deepEqual(g, before);
});
test("ignores non-year 4-digit quantities while keeping real dates", () => {
  assert.equal(year("Solar panels produce 1500 watts."), undefined);
  assert.equal(year("A meal contains 2000 calories."), undefined);
  assert.equal(year("Budget is $1200 for supplies."), undefined);
  assert.equal(year("In 1969, astronauts walked on the Moon."), "1969");
  assert.equal(year("Launched in 2026 for testing."), "2026");
  const g = extract("Solar panels produce 1500 watts.\nA typical meal has 2000 calories.");
  assert.equal(g.ideas.every((x) => x.date), false);
});
test("detects honest diagram kind from lesson structure", () => {
  const flight = extract(
    "In 1783, balloons carried people.\nIn 1903, the Wright brothers flew.\nIn 1969, astronauts reached the Moon.",
  );
  assert.equal(detectDiagram(flight.source, flight.ideas).kind, "timeline");
  const loop = extract(
    "Plan the release scope.\nBuild the core features.\nTest every workflow carefully.\nDeploy and the cycle begins again.",
  );
  assert.equal(detectDiagram(loop.source, loop.ideas).kind, "cycle");
  const flow = extract(
    "1. Light hits chlorophyll inside leaves.\n2. Energy splits water molecules.\n3. ATP powers the next reactions.\n4. Glucose is produced for growth.",
  );
  assert.equal(detectDiagram(flow.source, flow.ideas).kind, "flow");
  const concepts = extract(
    "Qubits store quantum information.\nSuperposition combines amplitudes.\nEntanglement links joint states.\nMeasurement yields classical bits.",
  );
  assert.equal(detectDiagram(concepts.source, concepts.ideas).kind, "concept");
  assert.equal(detectDiagram(concepts.source, concepts.ideas, true).kind, "water");
});
test("computes bounded SVG diagram layouts for 1 to 8 nodes", () => {
  for (let n = 1; n <= 8; n++) {
    const ideas = Array.from({ length: n }, (_, i) => ({ name: "Idea " + i, note: "Detail " + i }));
    for (const kind of ["flow", "timeline", "cycle", "concept"]) {
      if (kind === "cycle" && n < 3) continue;
      const layout = layoutDiagram(kind, ideas, 800, 360);
      assert.equal(layout.nodes.length, n);
      for (const node of layout.nodes) {
        assert.ok(node.x >= 0 && node.x <= 800);
        assert.ok(node.y >= 0 && node.y <= 360);
      }
      const expectedEdges = kind === "cycle" ? n : kind === "concept" ? n : Math.max(0, n - 1);
      assert.equal(layout.edges.length, expectedEdges);
    }
  }
});
