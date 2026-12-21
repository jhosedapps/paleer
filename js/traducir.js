/* Traducción en el dispositivo, gratis y sin servidor.
   - App de Android: ML Kit (plugins @capacitor-mlkit/translation y language-identification).
   - Computador: la IA integrada de Chrome (Translator y LanguageDetector).
   La primera vez se descarga el idioma; después funciona sin internet. Nada sale del dispositivo. */
export const IDIOMAS = { en: 'Inglés', pt: 'Portugués', fr: 'Francés', it: 'Italiano', de: 'Alemán', ja: 'Japonés', ko: 'Coreano', zh: 'Chino', ru: 'Ruso', ca: 'Catalán' };
const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;

export function motor() {
  if (P?.Translation) return 'android';
  if ('Translator' in self) return 'chrome';
  return null;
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
  return null;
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
  throw new Error('sin motor');
}
