# Folio AI architecture

1. Send the complete lesson to a configured generator. Assign numbered references to exact source passages on the server. Ask the generator to choose central concepts and produce concise, atomic notes, each with its passage ID. Preserve the existing diagram, timeline and summary views.
2. Validate types, bounds and unique passage IDs. Use a separate NLI cross-encoder with the exact source passage as premise and each note as hypothesis. Accept only high-confidence entailments. Replace rejected notes with extractive evidence. Fall back to the existing local guide when the backend is unavailable. NLI estimates support from the supplied lesson. It cannot establish whether the lesson itself is true.
3. Start with quantized DeBERTa v3 small. Compare it against MobileBERT MNLI and a word-overlap baseline on entailment, contradiction and unsupported claims. Track false accepts first, then accepted valid paraphrases and latency. Report the small evaluation separately from general model capability. This project integrates pretrained models without training on student data.
4. Support an OpenAI-compatible generator. Use structured output with OpenAI, and allow Qwen served by Ollama or another compatible host for open-weight inference. Compare generators on reference validity, concept coverage, factual preservation, latency and cost using the same lessons. Larger and multilingual lessons need separate evaluation.
5. Narrate the selected explanation with browser speech synthesis by default. ElevenLabs and Fish Audio are optional server adapters with explicit configuration. Evaluate technical vocabulary, acronyms, numbers, clarity and time to first audio before selecting a hosted provider.
6. Keep the existing static app available and deploy a Node web service for the AI version. Keep provider credentials server-side, cap input size and concurrency, and protect paid calls with a shared access code. Warm and test NLI against the host's memory limits before enabling provider credentials.

- [DeBERTa NLI model card](https://huggingface.co/cross-encoder/nli-deberta-v3-small)
- [Qwen3 model card](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507)
- [ElevenLabs speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)
- [Fish Audio speech API](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech)
