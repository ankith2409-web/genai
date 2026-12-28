# Folio

**Gen AI and Quantum AI Club · Problem 047 · Visual study guide from a lesson**

Paste a short lesson and revise it as a diagram, timeline or summary. Select any idea to see the passage behind it. Edit the explanation once and the change follows you into every view and practice card.

![The original water cycle lesson beside its interactive study guide](docs/before.png)

## Try it

Open [index.html](index.html) locally in a recent Chrome or Edge browser after downloading the repository. All fonts, icons and illustrations are included. There are no installation steps for the offline app.

For a local server, run `node server.js` with Node.js 22 or newer and open [Folio on your computer](http://127.0.0.1:4173). To run the engine checks, use `node --test engine.test.js`.

## One-minute demo

1. Choose **New lesson**, select **The Water Cycle** and press **Generate guide**.
2. Select **Condensation** in the picture. Read the matching blue passage on the left.
3. Click **Edit** beside the explanation and enter “Water vapor cools into tiny liquid droplets.” Save the change. The original paragraph still explains how droplets form clouds.
4. Open **Summary** to find the same edit. Return to **Diagram** and click the undo arrow to restore the previous explanation.
5. Try **A Brief History of Flight** for a dated timeline or **Quantum Computing** for a concept map. Use **Practice** to explain a term before revealing the answer. Mark missed cards to repeat them.

[Before the edit](docs/before.png) · [After the edit](docs/after.png)

![Edited explanation with unchanged source text](docs/after.png)

## How it works

The browser keeps one original text and up to eight ideas. Each idea stores a label, an explanation and the exact start and end of its passage. A student can change a label or explanation without changing the source. Editing the original produces a separate guide. **My guides** saves work in this browser on this device. Use **Export** for a text copy with evidence or a printable summary with the lesson.

- **Local mode** splits the text into sentences, skips exact duplicates, and ranks passages using recurring terms, dates and definition patterns. For long lessons, it samples consecutive sections so the ending gets coverage. It extracts source wording and works best with short English lessons. A lesson can contain up to 24,000 characters.
- **Diagrams** use the title as the parent of the selected concepts. The opening water cycle example has a dedicated illustration and four prepared explanations. Other lessons generate their own concept maps. A map shows membership in a topic, without claiming that one idea causes another.
- **Timelines** sort by year when all selected passages contain a recognized four-digit year. Otherwise they retain lesson order. The year heuristic cannot distinguish all dates from quantities.
- **Optional AI mode** appears when the local server starts with `OPENAI_API_KEY` set in its environment. Selecting it sends the chosen passages to OpenAI for concise notes using [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs). The server defaults to `gpt-4.1-mini` and accepts an `OPENAI_MODEL` override. The browser validates the item count and checks each term against its source passage. This checks references, not factual accuracy. Compare the explanation with the original. If the request or validation fails, Folio uses the local guide. The key stays on the local server.

## Render deployment

The repository includes a Render Blueprint for a free static site. The build command is `node build.js` and the publish directory is `dist`. Only the frontend and its assets are published. The static deployment provides local lesson processing, editing, practice and exports. The optional OpenAI server endpoint is available only when running the Node server.

## AI backend

See the [architecture and evaluation plan](docs/AI-ARCHITECTURE.md). Use Node.js 22 or newer, run `npm ci`, and start with `node server.js`. Set `OPENAI_API_KEY` for OpenAI or set `GEN_BASE_URL` and `GEN_MODEL` for an OpenAI-compatible endpoint. Set `GEN_API_KEY` when that endpoint requires authentication. For example, local Ollama uses `GEN_BASE_URL=http://127.0.0.1:11434/v1` and the name of an installed model. On Render set `FOLIO_ACCESS_CODE` to protect generation and hosted speech. Enter the code in the app when requesting those features.

The first AI request downloads the quantized NLI model. `node benchmark.js` compares both NLI models and the overlap baseline on ten labeled examples. `node benchmark.js generation` runs the configured generator on a sample lesson and prints the source-linked results.

The Listen button uses voices available in the browser by default. For hosted speech, configure `ELEVENLABS_API_KEY` and optionally `ELEVENLABS_VOICE_ID`, or configure `TTS_PROVIDER=fish`, `FISH_API_KEY` and optionally `FISH_VOICE_ID`.

## Project files

The [plan](PLAN.md) covers the assignment and acceptance demo. [engine.js](engine.js) handles passage selection and validation, [app.js](app.js) manages interaction and browser storage, and [server.js](server.js) provides the optional local AI endpoint. [engine.test.js](engine.test.js) tests source alignment, ranking and edge cases.

The water cycle landscape was generated for this project. The interactive labels and arrows are rendered separately. Local fonts are [DM Sans](assets/dm-sans-LICENSE.txt) and [Lora](assets/lora-LICENSE.txt).
