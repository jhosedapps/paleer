/* Traducción en el dispositivo, gratis y sin servidor.
   - App de Android: ML Kit (plugins @capacitor-mlkit/translation y language-identification).
   - Chrome de computador: la IA integrada (Translator y LanguageDetector).
   - Firefox, Brave y otros: Bergamot en WebAssembly (js/traducir-web.js), por ahora inglés → español.
   La primera vez se descarga el idioma; después funciona sin internet. Nada sale del dispositivo. */
export const IDIOMAS = { en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán', ja: 'Japonés', ko: 'Coreano', zh: 'Chino', ru: 'Ruso', ca: 'Catalán' };
import * as web from './traducir-web.js';
const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;

export function motor() {
  if (P?.Translation) return 'android';
  if ('Translator' in self) return 'chrome';
  if (web.disponible()) return 'web';
  return null;
}
// idiomas que se pueden traducir con el motor actual (null = todos los de IDIOMAS)
export function idiomasMotor() { return motor() === 'web' ? Object.keys(web.PARES) : null; }
export const pesoDescarga = async de => motor() === 'web' && !(await web.yaBajado(de)) ? 'unos 36 MB' : null;

/* sin detector integrado: una aproximación por palabras frecuentes, suficiente para saber si ya está en español o en inglés */
const FREC = {
  es: ' el la de que y en los las un una por con para es no se lo del al como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros mi mis tú te ti tu tus ellas ',
  en: " the of and to a in is it you that he was for on are with as i his they be at one have this from or had by not but what some we can out other were all there when up use your how said an each she which do their if will way about many then them would like so these her see him has more could go come did my no get me know just think yes oh hey what's don't i'm it's ",
  pt: ' o a de que e do da em um para é com não uma os no se na por mais as dos como mas foi ao ele das tem à seu sua ou ser quando muito há nos já está eu também só pelo pela até isso ela entre era depois sem mesmo aos ter seus quem nas me esse eles estão você ',
  fr: ' le la de et les des en un une du que est pour qui dans pas sur au plus ne par je il elle ce avec se son sont mais nous vous ils ou été comme tout cette sa ses aux bien leur fait ',
};
function adivinar(texto) {
  const pal = (texto.toLowerCase().match(/[a-záéíóúñüçàèãõâêôœ']+/g) || []);
  if (pal.length < 3) return null;
  let mejor = null, max = 0;
  for (const [l, lista] of Object.entries(FREC)) {
    const n = pal.filter(w => lista.includes(' ' + w + ' ')).length / pal.length;
    if (n > max) { max = n; mejor = l; }
  }
  return max >= 0.15 ? mejor : null;
}

export async function detectar(texto) {
  try {
    if (P?.LanguageIdentification) {
      const { language } = await P.LanguageIdentification.identifyLanguage({ text: texto });
      return language && language !== 'und' ? language.split('-')[0] : null;
    }
    if ('LanguageDetector' in self) {
      const d = await LanguageDetector.create();
      const [r] = await d.detect(texto);
      return r && r.detectedLanguage !== 'und' && r.confidence > 0.4 ? r.detectedLanguage.split('-')[0] : null;
    }
  } catch {}
  return adivinar(texto);
}

const listos = {};
export async function traducir(texto, de, alProgreso) {
  if (de === 'es') return texto;
  if (motor() === 'android') {
    const { text } = await P.Translation.translate({ text: texto, sourceLanguage: de, targetLanguage: 'es' });
    return text;
  }
  if (motor() === 'chrome') {
    if (!listos[de]) {
      const disp = await Translator.availability({ sourceLanguage: de, targetLanguage: 'es' });
      if (disp === 'unavailable') throw new Error('idioma');
      listos[de] = await Translator.create({
        sourceLanguage: de, targetLanguage: 'es',
        monitor(m) { m.addEventListener('downloadprogress', e => alProgreso?.(e.loaded)); }
      });
    }
    return listos[de].translate(texto);
  }
  if (motor() === 'web') return web.traducir(texto, de, alProgreso);
  throw new Error('sin motor');
}
