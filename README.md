# Folio

Folio turns a lesson into a diagram, timeline, or summary and links every idea to the original passage. Built for **Gen AI and Quantum AI Club · Problem 047**.

**[Open the live app](https://folio-study-guide-ai.onrender.com/)** · [Read the architecture](docs/ARCHITECTURE.md) · [Download the Guide](docs/folio-guide.pdf)

![Folio's study guide and original lesson](docs/workspace.png)

## Try it in one minute

1. Open **New lesson**, paste your own text (or drag and drop a **.pdf**, **.txt**, or **.md** handout — PDFs are parsed locally in the browser with lazy-loaded PDF.js, zero CDN), and choose **Generate guide**. AI mode uses Gemini and verifies its output when hosted generation is available. Turn it off to generate locally.
2. Switch between **Diagram**, **Timeline**, and **Summary**. For pasted lessons, Folio automatically draws a **process flow**, **cycle diagram**, **timeline flow**, or **concept map** with SVG connectors from the text structure, and lets you switch layouts (**Flow / Cycle / Map**). Manual overrides to directed views are labeled **Reading order**. **Summary** gives an expanded study sheet (lesson overview, study note, **From the lesson** source context, key terms, and quick-jump chips), distinct from the compact **Timeline** view.
3. Select an idea to highlight its source. Use **Show source passage** to jump directly to the evidence.
4. For the assignment demo, open the Water Cycle example and select **Condensation**. Choose **Edit note**, enter “Water vapor cools into tiny liquid droplets,” and switch to **Summary**. The same edit appears there. Use Undo to restore the guide note.
5. Use **Practice** for recall, **Listen** for narration, and **Export** to download text or print a PDF.

## Demonstrated edit (before → after)

| Before (original guide note) | After (edited note + Undo) |
| --- | --- |
| ![Water Cycle Condensation before edit](docs/before.png) | ![Water Cycle Condensation after edit](docs/after.png) |

## Adaptive diagrams for any lesson

| Process flow (numbered steps) | Concept map (topic definitions) |
| --- | --- |
| ![Photosynthesis process flow diagram](docs/diagram-flow.png) | ![Quantum Computing concept map diagram](docs/diagram-concept.png) |

![A Brief History of Flight timeline flow diagram](docs/diagram-timeline.png)

## How Folio checks notes

Gemini proposes short structured notes linked to numbered passages. The server checks the references and asks DeBERTa whether each exact passage supports the claim. For numeric claims, a separate rule checks whether the value belongs to the right group. An unsupported or ambiguous note falls back to the original wording. Student edits receive an **Edited** label.

For example, “Eight were placed by a window and four were placed in shade” does not support “Eight were placed in shade.” Matching the number alone misses that group swap.

| DeBERTa acceptance policy | Correct decisions | False accepts |
| --- | ---: | ---: |
| Previous numeric check | 125 / 144 | 3 |
| Quantity attribution check | **130 / 144** | **0** |

The evaluation uses 36 short English lesson fixtures, including a separate 40-claim holdout. It measures agreement with the lesson and does not assess outside facts. [Model comparison and reproduction commands](docs/NLI-BENCHMARK.md)

## Run it locally

Use Node.js 22 or later.

```sh
npm ci
node server.js
node --test engine.test.js
```

Open [localhost:4173](http://127.0.0.1:4173). The local lesson generator uses no provider credentials. The optional AI and speech services are configured with server environment variables.

| Variable | Purpose |
| --- | --- |
| `GEN_BASE_URL`, `GEN_API_KEY`, `GEN_MODEL` | Gemini or another OpenAI-compatible endpoint |
| `NLI_MODEL` | Overrides the default quantized DeBERTa model |
| `TTS_PROVIDER=fish`, `FISH_API_KEY` | Fish Audio narration |
| `FISH_MODEL`, `FISH_VOICE_ID` | Optional Fish Audio overrides |

The hosted app requires no login or access code. It stores saved guides in your browser. Public generation and speech have shared quotas, and local mode stays available when a hosted provider is unavailable. `node build.js` produces a static frontend, including local generation and the study views.

[Build plan](PLAN.md) · [Architecture and provider boundaries](docs/ARCHITECTURE.md) · [Guide](docs/folio-guide.pdf)
