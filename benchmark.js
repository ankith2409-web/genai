const { infer } = require("./nli");
const { generate } = require("./ai");
const { performance } = require("node:perf_hooks");

const cases = [
  ["Cloud droplets form when rising water vapor cools.", "Cooling vapor forms cloud droplets.", true],
  ["Cloud droplets form when rising water vapor cools.", "Heating vapor forms cloud droplets.", false],
  ["The school opened in 1987.", "The school opened in 1978.", false],
  ["Ribosomes assemble proteins.", "Proteins are made by ribosomes.", true],
  ["The membrane does not let large molecules pass freely.", "Large molecules can pass freely through the membrane.", false],
  ["Mars has two moons.", "Mars has two natural satellites.", true],
  ["Mars has two moons.", "The larger moon is Phobos.", false],
  ["Evaporation turns liquid water into vapor.", "Vapor can form from liquid water by evaporation.", true],
  ["The sample was warmed to 60 °C.", "The sample was warmed to 60 °F.", false],
  ["Only the blue light was absorbed.", "The blue light was absorbed.", true],
];

async function run() {
  if (process.argv[2] === "generation") {
    const lesson = "The water cycle\nEvaporation turns liquid water into vapor. Condensation forms droplets when vapor cools. Precipitation returns water to Earth as rain or snow. Water collects in rivers and oceans.";
    const start = performance.now();
    const items = await generate(lesson);
    console.log(JSON.stringify({ model: process.env.GEN_MODEL, ms: Math.round(performance.now()-start), items }, null, 2));
    return;
  }
  const baseline = (premise, hypothesis) => {
    const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu);
    const known = new Set(words(premise));
    const claim = words(hypothesis);
    return claim.filter((word) => known.has(word)).length / claim.length >= 0.65;
  };
  for (const model of process.argv.slice(2).length ? process.argv.slice(2) : [
    "overlap", "Xenova/mobilebert-uncased-mnli", "Xenova/nli-deberta-v3-small",
  ]) {
    const start = performance.now();
    const results = [];
    for (const [premise, hypothesis, expected] of cases) {
      const score = model === "overlap" ? null : await infer(premise, hypothesis, model);
      const accepted = score ? score.entailment >= 0.8 && score.contradiction <= 0.1 : baseline(premise, hypothesis);
      results.push({ hypothesis, expected, accepted, score });
    }
    console.log(JSON.stringify({
      model, ms: Math.round(performance.now()-start),
      supportedAccepted: results.filter(x=>x.expected && x.accepted).length,
      unsupportedAccepted: results.filter(x=>!x.expected && x.accepted).length, results,
    }));
  }
}
run().catch(error=>{ console.error(error); process.exitCode = 1; });
