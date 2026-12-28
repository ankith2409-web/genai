const { matchesQuantities } = require("./quantities");
const models = new Map();
const defaultModel = process.env.NLI_MODEL || "Xenova/nli-deberta-v3-small";

async function load(modelId) {
  const { AutoTokenizer, AutoModelForSequenceClassification } = await import("@huggingface/transformers");
  const tokenizer = await AutoTokenizer.from_pretrained(modelId);
  const model = await AutoModelForSequenceClassification.from_pretrained(modelId, {
    dtype: "q8",
    session_options: {
      intraOpNumThreads: 1,
      interOpNumThreads: 1,
      enableCpuMemArena: false,
      enableMemPattern: false,
      graphOptimizationLevel: "disabled",
      extra: { session: { disable_prepacking: "1" } },
    },
  });
  return { tokenizer, model };
}

async function infer(premise, hypothesis, modelId = defaultModel) {
  if (!models.has(modelId)) {
    models.set(modelId, load(modelId).catch((error) => {
      models.delete(modelId);
      throw error;
    }));
  }
  const { tokenizer, model } = await models.get(modelId);
  const inputs = tokenizer(premise, { text_pair: hypothesis, truncation: true, max_length: 384 });
  const { logits } = await model(inputs);
  const raw = Array.from(logits.data, Number);
  const weights = raw.map((score) => Math.exp(score - Math.max(...raw)));
  const total = weights.reduce((sum, score) => sum + score, 0);
  const probabilities = Object.fromEntries(weights.map((w, i) => [
    model.config.id2label[i].toLowerCase(), w / total
  ]));
  if (!Object.hasOwn(probabilities, "entailment")) throw new Error("Unknown NLI label mapping");
  return probabilities;
}
function acceptsLegacy(scores, premise, hypothesis) {
  const quantities = (text) => Array.from(
    text.matchAll(/\d+(?:[.,]\d+)*(?:\s?°[CF]|%|\s(?:kg|km|cm|mm|mg|mph)\b)?/g),
    (match) => match[0].replace(/\s/g, ""),
  );
  const sourceQuantities = new Set(quantities(premise));
  return scores.entailment >= 0.8 && scores.contradiction <= 0.1 &&
    quantities(hypothesis).every((value) => sourceQuantities.has(value));
}
function accepts(scores, premise, hypothesis) {
  return scores.entailment >= 0.8 && scores.contradiction <= 0.1 &&
    matchesQuantities(premise, hypothesis);
}
module.exports = { infer, accepts, acceptsLegacy, modelId: defaultModel };
