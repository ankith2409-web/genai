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
  const year = (text) => text.match(/\b(?:1\d{3}|20\d{2}|21\d{2})\b/)?.[0];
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
  return { extract, applyAI, passages, year };
})();
if (typeof module !== "undefined") module.exports = Engine;
