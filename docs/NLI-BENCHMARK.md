# NLI comparison

The comparison uses 40 labeled claims across ten English lessons. Each lesson has two supported claims, one contradiction, and one new claim the lesson does not establish. The fixtures include dates, units, swapped roles and quantities, negation, process order, and plausible extra details. The two quantized models ran sequentially in separate Node processes on the same Windows CPU with one ONNX thread. Latency is per passage/claim pair after model initialization. It excludes generation, networking, and the Render cold start.

| Metric | MobileBERT MNLI | DeBERTa v3 Small NLI |
| --- | ---: | ---: |
| Correct three-way labels | 27/40 (67.5%) | 28/40 (70%) |
| Correct accept/reject decisions with model threshold alone | 30/40 (75%) | 32/40 (80%) |
| Correct accept/reject decisions with Folio policy | 30/40 (75%) | 33/40 (82.5%) |
| Supported claims kept with Folio policy | 11/20 | 14/20 |
| Contradictions kept with Folio policy | 1/10 | 1/10 |
| Unsupported extra claims kept with Folio policy | 0/10 | 0/10 |
| Median warm inference | 10.0 ms | 17.1 ms |
| 95th percentile warm inference | 12.3 ms | 19.8 ms |

Folio requires at least 0.8 entailment and at most 0.1 contradiction. Its quantity guard also rejects a numeric expression or unit absent from the exact passage. That guard blocked DeBERTa's false acceptance of 60 °F when the lesson said 60 °C. DeBERTa still accepted a wrong claim that reused a number already present and assigned it to the wrong group. MobileBERT accepted a reversal of who could approve schedule changes. Neither model can check outside facts or guarantee that its accepted paraphrases are correct.

DeBERTa is the deployment choice because it kept three more supported claims at the same observed false-accept count under Folio's policy. The dataset is small and designed for error analysis. It does not establish a universal accuracy ranking.

## Render settings

The first DeBERTa request on the free instance returned a gateway error and the instance restarted. With ONNX graph optimization, memory patterns, and weight prepacking disabled, the next deployment checked all four notes for a new rain-gauge lesson successfully.

The same 40-claim suite had identical Folio accept/reject results with the live settings. On the local CPU, warm median and p95 latency were 13.9 ms and 17.1 ms for MobileBERT, and 106.2 ms and 143.1 ms for DeBERTa. Both models gave 27/40 correct three-way labels with these settings. The earlier table records the initial configuration.

## Reproduce

### Quantity attribution regression

Using the same DeBERTa inference scores for each pair, the updated guard raised correct accept/reject decisions from **125/144 to 130/144** and false accepts fell from **3 to 0**. The earlier 40 cases improved from 33 to 34, the 64 development cases improved from 55 to 58, and the separate 40-claim holdout improved from 37 to 38. The holdout had zero false accepts under both policies.

The seedling error was reproduced with an incorrect count from a neighboring clause. The new rule rejected the count swap and kept the supported paraphrases. These are authored English fixtures. Zero false accepts on this set does not imply zero errors on new lessons.

```sh
node compare-nli.js Xenova/nli-deberta-v3-small nli-cases.json
node compare-nli.js Xenova/nli-deberta-v3-small quantity-cases.json
node compare-nli.js Xenova/nli-deberta-v3-small quantity-holdout.json
```

Run each command separately after installing dependencies. This uses the current deployment settings. The script reports all per-claim scores, three-way accuracy, accept/reject totals, model initialization plus first inference, and warm latency.

```sh
node compare-nli.js Xenova/mobilebert-uncased-mnli
node compare-nli.js Xenova/nli-deberta-v3-small
```
