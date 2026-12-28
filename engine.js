// Source ranges refer to the untouched input, including spaces and line breaks.
const Engine = (() => {
  const stop = new Set(
    "a an the of in at on out to from with and or as it its their his her them by is are was were can has had have this that these those for when during then next first second third finally also which into through they he she we you be been become called known process important part one some most many does do there here how what why where often may will uses use about between over after before each".split(
      " ",
    ),
  );
  const words = (text) => [
    ...text.matchAll(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu),
  ];
  const meaningful = (w) => !stop.has(w.toLowerCase()) && !/^\d+$/.test(w);
  const unitSuffix =
    "watts?|kilowatts?|calories?|kcal|meters?|metres?|kilometers?|centimeters?|millimeters?|miles?|feet|ft|inches?|kg|grams?|mg|liters?|litres?|ml|dollars?|euros?|pounds?|tons?|volts?|amps?|hz|khz|mhz|ghz|pixels?|px|ms|seconds?|minutes?|hours?|days?|weeks?|months?|students?|people|users?|items?|words?|bytes?|kb|mb|gb|tb|rpm|mph|kph|percent|°|units?|points?|steps?|lines?|rows?|pages?";
  const year = (text) => {
    for (const match of text.matchAll(/\b(?:1\d{3}|20\d{2}|21\d{2})\b/g)) {
      const i = match.index;
      const before = text.slice(Math.max(0, i - 1), i);
      const after = text.slice(i + match[0].length);
      if (/[$₹€£]/.test(before)) continue;
      if (new RegExp(`^\\s*(?:${unitSuffix})(?![a-z])|^%`, "i").test(after)) continue;
      return match[0];
    }
    return undefined;
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const clean = (text) =>
    text
      .replace(
        /^(?:[-*•#]+\s*|\d{1,2}[.)]\s+|(?:first|next|then|finally|second|third|lastly)[,:]?\s+)/i,
        "",
      )
      .trim();
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });

  function passages(source) {
    const result = [];
    for (const line of source.matchAll(/[^\r\n]+/g)) {
      const prefix = line[0].match(/^\s*\d{1,2}[.)]\s+/)?.[0].length || 0;
      for (const { segment, index } of segmenter.segment(
        line[0].slice(prefix),
      )) {
        const chunks = segment.matchAll(/[^;]+;?/g);
        for (const chunk of chunks) {
          const text = chunk[0].trim();
          if (!words(text).length) continue;
          const start =
            line.index + prefix + index + chunk.index + chunk[0].indexOf(text);
          result.push({ text, start, end: start + text.length });
        }
      }
    }
    return result;
  }

  function label(text, counts) {
    const body = clean(text)
      .replace(/^(?:in |by )?\d{4}\s*[,–:—-]?\s*/i, "")
      .replace(/^(?:the|a|an)\s+/i, "");
    const def = body.match(
      /^(.{1,48}?)(?:\s+(?:is|are|was|were|refers to|means|describes|occurs|happens|involves|helps?|allows?|can|uses?|takes?|creates?|converts?|begins?|starts?|plays?|has|have|became|developed|discovered|invented|released|launched|controls?|stores?|regulates?|provide[sd]?|produces?|makes?|protects?|transports?|carries|carried|flew|walked|formed|forms|contains?|consists?|explains?|changes?|absorbs?)\b|[:—–])/i,
    );
    if (
      def &&
      words(def[1]).length <= 5 &&
      words(def[1]).some((m) => meaningful(m[0]))
    )
      return def[1].trim();
    const tokens = words(body);
    let best,
      max = -1;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i][0];
      if (!meaningful(token)) continue;
      const score =
        Math.min(counts.get(token.toLowerCase()) || 1, 4) +
        Math.min(token.length, 12) / 5 +
        4 / (1 + i);
      if (score > max) {
        best = i;
        max = score;
      }
    }
    if (best === undefined) return (words(text)[0]?.[0] || "Idea").slice(0, 48);
    const first = tokens[best],
      next = tokens[best + 1];
    if (next && /^[A-Z]/.test(next[0]) && meaningful(next[0]))
      return body.slice(first.index, next.index + next[0].length).slice(0, 48);
    return first[0].slice(0, 48);
  }

  function extract(source, title = "") {
    const parts = passages(source);
    if (!parts.length) throw Error("Enter a lesson with at least one word.");
    const counts = new Map();
    for (const p of parts) {
      p.keys = new Set(
        words(p.text)
          .map((m) => m[0].toLowerCase())
          .filter(meaningful),
      );
      for (const w of p.keys) counts.set(w, (counts.get(w) || 0) + 1);
    }
    const first = parts[0];
    if (
      parts.length > 1 &&
      first.text.length < 65 &&
      !/[.!?;:]$|^[-*•]|\b(is|are|was|were)\b/i.test(first.text) &&
      !year(first.text) &&
      !source.slice(0, first.start).trim() &&
      /\n/.test(source.slice(first.end, parts[1].start))
    ) {
      title = title.trim() || clean(first.text);
      parts.shift();
    }
    const seen = new Set();
    const distinct = parts.filter(({ text }) => {
      const key = text.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    // Rank within consecutive sections so the end of a longer lesson still gets coverage.
    const size = Math.min(8, distinct.length);
    const score = (p) =>
      (year(p.text) ? 3 : 0) +
      (/\b(is|are|means|because|therefore)\b|[:—]/i.test(p.text) ? 2 : 0) +
      [...p.keys].reduce((sum, w) => sum + Math.min(4, counts.get(w)), 0) /
        Math.sqrt(p.keys.size + 1);
    const used = new Set();
    const ideas = Array.from({ length: size }, (_, i) => {
      const group = distinct.slice(
        Math.floor((i * distinct.length) / size),
        Math.floor(((i + 1) * distinct.length) / size),
      );
      const p = group.sort((a, b) => score(b) - score(a))[0];
      let term = label(p.text, counts);
      if (used.has(term.toLowerCase())) {
        const alternatives = words(p.text)
          .map((m) => m[0])
          .filter((w) => meaningful(w) && !used.has(w.toLowerCase()));
        term =
          alternatives.sort((a, b) => b.length - a.length)[0]?.slice(0, 48) ||
          term;
      }
      used.add(term.toLowerCase());
      const note =
        clean(p.text).replace(/^[^:]{1,42}:\s+/, (m) =>
          m.trim().slice(0, -1) === term ? "" : m,
        ) || p.text;
      return {
        start: p.start,
        end: p.end,
        term,
        name: cap(term),
        note: cap(note),
        date: year(p.text),
      };
    });
    if (ideas.every((x) => x.date)) ideas.sort((a, b) => a.date - b.date);
    return { title: title.trim() || ideas[0].name, source, ideas };
  }

  function applyAI(guide, items) {
    if (!Array.isArray(items) || items.length !== guide.ideas.length)
      throw Error("Incomplete AI response.");
    const ideas = guide.ideas.map((idea, i) => {
      const item = items[i];
      const passage = guide.source.slice(idea.start, idea.end);
      if (
        typeof item?.term !== "string" ||
        !item.term.trim() ||
        item.term.length > 48 ||
        !passage.includes(item.term) ||
        typeof item.note !== "string" ||
        !item.note.trim() ||
        item.note.length > 500
      )
        throw Error("Could not match AI output to the lesson.");
      return {
        ...idea,
        term: item.term,
        name: cap(item.term),
        note: item.note.trim(),
      };
    });
    return { ...guide, ideas, ai: true };
  }
  function detectDiagram(source, ideas, isWater = false) {
    if (isWater) return { kind: "water", label: "Cycle diagram", reason: "Illustrated water cycle" };
    const n = ideas.length;
    if (n <= 1) return { kind: "concept", label: "Concept diagram", reason: "Single idea" };
    if (ideas.every((x) => x.date)) {
      return { kind: "timeline", label: "Timeline flow", reason: "Chronological dates in lesson" };
    }
    const cycleCue =
      /\b(?:begins?\s+again|starts?\s+again|over\s+and\s+over|continuous(?:ly)?\s+(?:movement|loop|cycle)|repeats?\s+(?:itself|continuously)|returns?\s+to\s+(?:the\s+)?(?:start|beginning|first)|forms?\s+a\s+cycle|closed\s+loop|repeats?\s+the\s+(?:cycle|process))\b/i;
    if (n >= 3 && cycleCue.test(source)) {
      return { kind: "cycle", label: "Cycle diagram", reason: "Loop cues in lesson" };
    }
    const numberedLines = (source.match(/^\s*(?:\d{1,2}[.)]|step\s+\d+)\s+/gim) || []).length;
    const seqCue =
      /\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|next|then|after(?:ward|wards)?|finally|lastly|subsequently|before|stage\s+\d+|phase\s+\d+|step\s+\d+)\b/i;
    const flowVerb =
      /\b(?:turns?\s+into|becomes?|leads?\s+to|results?\s+in|produces?|creates?|converts?|transfers?|passes?\s+(?:to|into)|moves?\s+(?:to|into|through)|flows?\s+(?:to|into)|triggers?|causes?|splits?|powers?|feeds?\s+into|followed\s+by)\b/i;
    const headingCue =
      /\b(?:process|stages?|phases?|steps?|workflow|pipeline|lifecycle|sequence|mechanism|how\s+.+\s+works?)\b/i;
    const seqHits = ideas.filter((x) => seqCue.test(source.slice(x.start, x.end))).length;
    const verbHits = ideas.filter((x) => flowVerb.test(source.slice(x.start, x.end))).length;
    if (numberedLines >= 2 || seqHits >= 2 || verbHits >= 2 || headingCue.test(source.slice(0, 120))) {
      return { kind: "flow", label: "Process flow", reason: "Sequential steps in lesson" };
    }
    return { kind: "concept", label: "Concept map", reason: "Topic overview" };
  }

  function layoutDiagram(kind, ideas, width = 800, height = 360) {
    const n = ideas.length;
    if (n === 0) return { nodes: [], edges: [] };
    if (kind === "concept") {
      if (n === 1) {
        return {
          root: { x: 255, y: 180, w: 190 },
          nodes: [{ i: 0, x: 560, y: 180, w: 230, side: "right" }],
          edges: [{ from: -1, to: 0, d: "M350 180 C400 180, 400 180, 445 180" }],
        };
      }
      const leftCount = Math.ceil(n / 2);
      const rightCount = n - leftCount;
      const rootX = width / 2;
      const rootY = 180;
      const rootW = 166;
      const nodeW = 222;
      const leftX = 132;
      const rightX = width - 132;
      const colYs = (count) => {
        if (count === 1) return [rootY];
        const top = count >= 4 ? 66 : count === 3 ? 84 : 118;
        const bot = count >= 4 ? 294 : count === 3 ? 276 : 242;
        return Array.from({ length: count }, (_, k) => Math.round(top + ((bot - top) * k) / (count - 1)));
      };
      const leftYs = colYs(leftCount);
      const rightYs = colYs(rightCount);
      const nodes = [];
      const edges = [];
      for (let i = 0; i < leftCount; i++) {
        const y = leftYs[i];
        nodes.push({ i, x: leftX, y, w: nodeW, side: "left", compact: leftCount >= 4 });
        const x1 = rootX - rootW / 2;
        const x2 = leftX + nodeW / 2;
        const mid = Math.round((x1 + x2) / 2);
        edges.push({ from: -1, to: i, d: `M${x1} ${rootY} C${mid} ${rootY}, ${mid} ${y}, ${x2} ${y}` });
      }
      for (let k = 0; k < rightCount; k++) {
        const i = leftCount + k;
        const y = rightYs[k];
        nodes.push({ i, x: rightX, y, w: nodeW, side: "right", compact: rightCount >= 4 });
        const x1 = rootX + rootW / 2;
        const x2 = rightX - nodeW / 2;
        const mid = Math.round((x1 + x2) / 2);
        edges.push({ from: -1, to: i, d: `M${x1} ${rootY} C${mid} ${rootY}, ${mid} ${y}, ${x2} ${y}` });
      }
      return { root: { x: rootX, y: rootY, w: rootW }, nodes, edges };
    }

    if (kind === "cycle" && n >= 3) {
      const cx = width / 2;
      const cy = 180;
      const rx = n <= 4 ? 248 : 284;
      const ry = n <= 4 ? 108 : 114;
      const nodeW = n <= 4 ? 176 : n <= 6 ? 156 : 142;
      const nodes = ideas.map((_, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
        return {
          i,
          x: Math.round(cx + rx * Math.cos(a)),
          y: Math.round(cy + ry * Math.sin(a)),
          w: nodeW,
          compact: true,
        };
      });
      const edges = ideas.map((_, i) => {
        const a0 = -Math.PI / 2 + (2 * Math.PI * i) / n;
        const a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / n;
        const pad = Math.min(0.42, (2 * Math.PI) / n * 0.27);
        const start = a0 + pad;
        const end = a1 - pad;
        const x1 = (cx + rx * Math.cos(start)).toFixed(1);
        const y1 = (cy + ry * Math.sin(start)).toFixed(1);
        const x2 = (cx + rx * Math.cos(end)).toFixed(1);
        const y2 = (cy + ry * Math.sin(end)).toFixed(1);
        return { from: i, to: (i + 1) % n, d: `M${x1} ${y1} A${rx} ${ry} 0 0 1 ${x2} ${y2}` };
      });
      return { nodes, edges, center: { x: cx, y: cy } };
    }

    // Directional flow or timeline: single row for <= 4, serpentine 2-row snake for 5..8
    const nodes = [];
    const edges = [];
    if (n <= 4) {
      const cardW = n === 1 ? 340 : n === 2 ? 276 : n === 3 ? 214 : 166;
      const gap = n === 1 ? 0 : n === 2 ? 96 : n === 3 ? 42 : 28;
      const total = n * cardW + (n - 1) * gap;
      const startX = (width - total) / 2 + cardW / 2;
      const y = 180;
      for (let i = 0; i < n; i++) {
        nodes.push({ i, x: Math.round(startX + i * (cardW + gap)), y, w: cardW, row: 0 });
      }
      for (let i = 0; i < n - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        edges.push({ from: i, to: i + 1, d: `M${a.x + cardW / 2 + 4} ${y} L${b.x - cardW / 2 - 6} ${y}` });
      }
      return { nodes, edges };
    }

    const topCount = Math.ceil(n / 2);
    const botCount = n - topCount;
    const cardW = topCount === 3 ? 214 : 166;
    const gap = topCount === 3 ? 42 : 28;
    const total = topCount * cardW + (topCount - 1) * gap;
    const startX = (width - total) / 2 + cardW / 2;
    const yTop = 98;
    const yBot = 262;
    const cardH = 92;
    for (let i = 0; i < topCount; i++) {
      nodes.push({
        i,
        x: Math.round(startX + i * (cardW + gap)),
        y: yTop,
        w: cardW,
        row: 0,
        compact: true,
      });
    }
    for (let k = 0; k < botCount; k++) {
      const i = topCount + k;
      const col = topCount - 1 - k;
      nodes.push({
        i,
        x: Math.round(startX + col * (cardW + gap)),
        y: yBot,
        w: cardW,
        row: 1,
        compact: true,
      });
    }
    for (let i = 0; i < n - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      if (a.row === b.row) {
        if (b.x > a.x) {
          edges.push({ from: i, to: i + 1, d: `M${a.x + cardW / 2 + 4} ${a.y} L${b.x - cardW / 2 - 6} ${b.y}` });
        } else {
          edges.push({ from: i, to: i + 1, d: `M${a.x - cardW / 2 - 4} ${a.y} L${b.x + cardW / 2 + 6} ${b.y}` });
        }
      } else {
        edges.push({
          from: i,
          to: i + 1,
          d: `M${a.x} ${a.y + cardH / 2 + 3} L${b.x} ${b.y - cardH / 2 - 6}`,
        });
      }
    }
    return { nodes, edges };
  }

  return { extract, applyAI, passages, year, detectDiagram, layoutDiagram };
})();
if (typeof module !== "undefined") module.exports = Engine;
