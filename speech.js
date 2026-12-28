const eleven = process.env.ELEVENLABS_API_KEY;
const fish = process.env.FISH_API_KEY;

async function speak(text) {
  if (fish && process.env.TTS_PROVIDER === "fish") {
    return fetch("https://api.fish.audio/v1/tts", {
      method: "POST", signal: AbortSignal.timeout(20000),
      headers: { Authorization: "Bearer " + fish, "Content-Type": "application/json", model: process.env.FISH_MODEL || "s2.1-pro-free" },
      body: JSON.stringify({ text, reference_id: process.env.FISH_VOICE_ID || "933563129e564b19a115bedd57b7406a", format: "mp3" }),
    });
  }
  const voice = encodeURIComponent(process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb");
  return fetch("https://api.elevenlabs.io/v1/text-to-speech/" + voice, {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: { "xi-api-key": eleven, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
  });
}
module.exports = { speak, enabled: Boolean(process.env.TTS_PROVIDER === "fish" ? fish : eleven) };
