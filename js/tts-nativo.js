/* En la app de Android (Capacitor) el WebView no trae speechSynthesis.
   Este archivo imita esa API con @capacitor-community/text-to-speech,
   así el lector (js/libro.js) usa el mismo código en web y en Android. */
const C = window.Capacitor, P = C?.Plugins?.TextToSpeech;
if (C?.isNativePlatform?.() && P) {
  let voces = []; const avisos = new Set(); let actual = null;
  P.getSupportedVoices().then(r => { voces = (r.voices || []).map((v, i) => ({ ...v, i })); avisos.forEach(f => f()); }).catch(() => {});
  class Frase { constructor(text) { this.text = text; this.lang = 'es-419'; this.rate = 1; this.volume = 1; this.voice = null; this.onboundary = null; this.onend = null; this.onerror = null; } }
  // Android avisa por dónde va la voz: sirve para resaltar la palabra (js/kids.js)
  try { P.addListener('onRangeStart', r => { if (actual && !actual.cancelada) actual.onboundary?.({ name: 'word', charIndex: r.start }); }); } catch {}
  window.SpeechSynthesisUtterance = Frase;
  window.speechSynthesis = {
    getVoices: () => voces,
    addEventListener: (ev, f) => { if (ev === 'voiceschanged') avisos.add(f); },
    speak(u) {
      actual = u;
      P.speak({ text: u.text, lang: u.lang, rate: u.rate, volume: u.volume, ...(u.voice ? { voice: u.voice.i } : {}), category: 'playback' })
        .then(() => { if (!u.cancelada) u.onend?.({}); })
        .catch(e => { if (!u.cancelada) u.onerror?.({ error: String(e?.message || e) }); });
    },
    cancel() { if (actual) actual.cancelada = true; actual = null; P.stop().catch(() => {}); }
  };
}
