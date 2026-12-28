# Folio architecture

The browser keeps the original lesson and makes every study view from the same list of ideas. The server proposes and checks new notes. It returns character offsets into the original text so the browser can show exactly what supports each note.

```mermaid
flowchart LR
    A["Browser · paste or import lesson"] --> B{"AI guide enabled?"}
    B -->|No| L["Local passage selection · engine.js"]
    B -->|Yes| C["POST /api/guide · server.js"]
    C --> D["Segment and index source passages · engine.js"]
    D --> E["Gemini proposes structured notes · ai.js"]
    E --> F["Check IDs, labels and lengths · ai.js"]
    F --> G["DeBERTa tests source entailment · nli.js"]
    G --> H["Bind quantities to their clauses · quantities.js"]
    H -->|Both checks pass| I["Source checked note"]
    H -->|Either check fails| J["Original passage"]
    L --> K["Shared guide state · app.js"]
    I --> K
    J --> K
    K --> V["Diagram · timeline · summary"]
    K --> W["Edit · undo · practice · export"]
    K --> X["Source reader · exact offsets"]
    K --> Y["Listen · POST /api/speech"]
    Y --> Z["Fish Audio MP3 · speech.js"]
    K --> S["Local browser library"]
```

## What crosses each boundary

| Boundary | Input | Output |
| --- | --- | --- |
| Browser to guide API | JSON with the unmodified lesson text, up to 24,000 characters | Up to eight ideas with `start`, `end`, `term`, `name`, `note`, `verification` and optional `date` |
| Passage selection to Gemini | Indexed passages and instructions for one short note per cited passage | Structured items with a passage ID, an exact term and a proposed note |
| Validation to NLI | Exact passage as premise and proposed note as hypothesis | Entailment, contradiction and neutral scores |
| NLI to quantity check | Passage, claim, and NLI scores | Accept only when entailment is at least 0.8, contradiction is at most 0.1 and the quantity rule passes |
| Browser to speech API | Selected idea title and note, up to 800 characters | An MP3 audio stream, with browser speech available on failure |

The server validates a proposed passage ID against its own list and checks that the term occurs there. The browser reads the returned offsets from the original string. When either verification check fails, the note becomes the cited source text and receives the **Original wording** label. When a student edits a note, **Edited** takes precedence over the verification label. A single idea object supplies the diagram, timeline, summary, practice prompt and export.

## Quantity attribution

A numeric lookup can establish that a number occurs in the lesson. It cannot tell which group owns it. For “Eight were placed by a window and the other four were placed in shade,” both numbers are present. The guard splits coordinated clauses, normalizes supported number words and common units, and requires a distinguishing context word when competing values are present. An exact source fragment can pass without paraphrasing. Ambiguous paraphrases return the original passage. This is a conservative lexical check. It does not solve arbitrary arithmetic, unit conversions, pronoun reference, or every relation schema.

## Runtime and data

- The [public Render web service](https://folio-study-guide-ai.onrender.com/) serves the browser app and the two APIs on one origin. The app supports direct access without an account or code. A process-level quota and one concurrent provider request limit shared use. Provider keys stay in Render environment variables. Set provider-level spend limits for persistent controls across instances or restarts.
- Local mode runs in the browser, and PDF drag-and-drop/import parses handouts client-side with lazy-loaded Mozilla PDF.js (`assets/pdf/`). Initial page load downloads zero PDF code until a PDF is selected. Scanned image-only or encrypted PDFs show clear guidance; long handouts cleanly load up to 24,000 characters at a paragraph/sentence boundary. AI mode sends the lesson text to Gemini, and listening sends the selected note to Fish Audio. The guide library uses browser storage. The hosted app has no database.
- DeBERTa runs on CPU with 8-bit ONNX weights. The deployed settings disable graph optimization, memory patterns and weight prepacking to fit Render's free instance.
- If hosted generation fails, the form keeps the pasted lesson and offers local generation. When the speech API fails, the app tries the browser's speech voice.
- The diagram for newly generated lessons picks an honest SVG layout from the text (`Process flow` for sequential steps or transformation verbs, `Cycle diagram` for explicit loop wording, `Timeline flow` when every idea has a real date, and an undirected `Concept map` with curved Bézier branches for topic definitions). Students can switch between **Flow**, **Cycle**, and **Map**; manually choosing a directed view on text without sequence cues labels it **Reading order** and uses dashed connectors. The water-cycle example keeps its authored illustration and sequence arrows. Folio does not infer hidden causal edges for arbitrary prose.

[Model and quantity evaluation](NLI-BENCHMARK.md) · [Project README](../README.md)
