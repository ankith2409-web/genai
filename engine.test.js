const { test } = require("node:test");
const assert = require("node:assert/strict");
const { extract, applyAI } = require("./engine");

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
