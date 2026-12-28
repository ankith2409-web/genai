const { performance } = require("node:perf_hooks");
const { infer, accepts, acceptsLegacy } = require("./nli");
const lessons = process.argv[3] ? require(require("node:path").resolve(process.argv[3])) : require("./nli-cases.json");

async function run(model) {
  const start = performance.now();
  await infer("The door is open.", "The door is not closed.", model);
  const loadAndFirstInferenceMs = Math.round(performance.now() - start);
  const results = [];
  const times = [];
  for (const { lesson, source, claims } of lessons) {
    for (const [expected, claim] of claims) {
      const before = performance.now();
      const scores = await infer(source, claim, model);
      times.push(performance.now() - before);
      const predicted = Object.keys(scores).reduce((best, label) => scores[label] > scores[best] ? label : best);
      const rawAccepts = scores.entailment >= 0.8 && scores.contradiction <= 0.1;
      const accepted = accepts(scores, source, claim);
      const previous = acceptsLegacy(scores, source, claim);
      results.push({ lesson, claim, expected, predicted, accepted, previous, rawAccepts, scores });
    }
  }
  times.sort((a,b) => a-b);
  const percentile = (n) => Math.round(times[Math.ceil(n * times.length) - 1] * 10) / 10;
  const counts = (field) => ({
    supportedAccepted: results.filter(x=>x.expected==="entailment" && x[field]).length,
    contradictionsAccepted: results.filter(x=>x.expected==="contradiction" && x[field]).length,
    unsupportedAccepted: results.filter(x=>x.expected==="neutral" && x[field]).length,
    correct: results.filter(x=>(x.expected==="entailment")===x[field]).length,
  });
  return {
    model, examples: results.length, loadAndFirstInferenceMs, medianMs: percentile(0.5), p95Ms: percentile(0.95),
    labelCorrect: results.filter(x=>x.predicted===x.expected).length,
    modelThreshold: counts("rawAccepts"), previousPolicy: counts("previous"),
    folioPolicy: counts("accepted"), results,
  };
}

const model = process.argv[2];
if (!model) throw Error("Pass a single Hugging Face model ID to compare-nli.js.");
run(model).then(result=>console.log(JSON.stringify(result, null, 2))).catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
