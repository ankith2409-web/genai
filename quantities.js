// A lexical guard for English quantities. NLI still evaluates the full claim.
const numberWords = new Map(
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ").map((word, i) => [word, String(i)]),
);
const units = "°\\s*[CF]|%|kilograms?|grams?|kilometers?|centimeters?|millimeters?|kg|km|cm|mm|mg|mph|percent";
const quantityPattern = () => new RegExp(
  "\\b(\\d+(?:[.,]\\d+)*|" + [...numberWords.keys()].join("|") + ")(?=$|[^a-z0-9])(?:\\s*(" + units + ")(?![a-z]))?",
  "gi",
);
const unitNames = new Map(Object.entries({
  kilogram:"kg", kilograms:"kg", gram:"g", grams:"g", kilometer:"km", kilometers:"km",
  centimeter:"cm", centimeters:"cm", millimeter:"mm", millimeters:"mm", percent:"%",
}));
const stop = new Set("a an the of to for by at on in with from and or but as is are was were be been being has have had its their they it all only received each other same per between during over more less".split(" "));

function quantities(text) {
  return [...text.matchAll(quantityPattern())].map(([full, count, unit = ""]) => {
    const key = count.toLowerCase();
    return (numberWords.get(key) || key.replace(/,(?=\d{3}(?:\D|$))/g, "")) +
      (unitNames.get(unit.toLowerCase()) || unit.toLowerCase().replace(/\s/g, ""));
  });
}

function anchors(text) {
  const words = text.replace(quantityPattern(), " ").match(/[a-z][a-z'-]*/gi) || [];
  const result = new Set();
  for (const [i, word] of words.entries()) {
    const key = word.toLowerCase();
    if (i > 0 && /^[A-Z]$/.test(word) && /^(tube|group|lot|batch|room|class|section|sample)$/i.test(words[i - 1])) {
      result.add(words[i - 1].toLowerCase() + "-" + key);
    } else if (key.length > 2 && !stop.has(key)) {
      result.add(key.replace(/(?:ing|ed|s)$/i, "").replace(/e$/, ""));
    }
  }
  return result;
}

function scopes(text) {
  const chunks = text.split(/(?<!\d)[.!?]\s+|(?<=\d)[.!?]\s+(?=[A-Z])|[;:\n]+/);
  return chunks.flatMap(chunk => {
    const parts = chunk.split(/\s+(?:and|but|while|whereas|versus)\s+|,(?=\s)/i);
    const containing = parts.filter(part => quantities(part).length);
    return containing.length > 1 ? parts : [chunk];
  }).map(text => ({ text, values: quantities(text), anchors: anchors(text) }));
}

function matchesQuantities(premise, hypothesis) {
  const evidence = scopes(premise);
  const distinctValues = new Set(quantities(premise));
  for (const claim of scopes(hypothesis)) {
    for (const value of claim.values) {
      const matches = evidence.filter(scope => scope.values.includes(value));
      if (!matches.length) return false;
      if (distinctValues.size < 2) continue;
      if (matches.some(scope => scope.text.toLowerCase().trim().includes(claim.text.toLowerCase().trim().replace(/[.!?]$/, "")))) continue;
      const others = evidence.filter(scope => scope.values.some(other => other !== value));
      // Require a distinguishing word near the same number. Ambiguous paraphrases
      // use the source passage instead of receiving a checked label.
      if (!matches.some(scope => {
        const competitors = others.filter(other => other !== scope);
        if (!competitors.length) return false;
        const competingWords = new Set(competitors.flatMap(other => [...other.anchors]));
        const identifiesScope = [...claim.anchors].some(word => scope.anchors.has(word) && !competingWords.has(word));
        const peerWords = new Set(competitors
          .filter(peer => [...peer.anchors].some(word => scope.anchors.has(word)))
          .flatMap(peer => [...peer.anchors]));
        const pointsElsewhere = [...claim.anchors].some(word => !scope.anchors.has(word) && peerWords.has(word));
        return identifiesScope && !pointsElsewhere && scope.values.every(other => other === value);
      })) return false;
    }
  }
  return true;
}
module.exports = { matchesQuantities };
