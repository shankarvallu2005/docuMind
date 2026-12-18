export const LANGUAGES = [
  { code: 'en', label: 'English', speech: 'en-US' },
  { code: 'hi', label: 'Hindi', speech: 'hi-IN' },
  { code: 'mr', label: 'Marathi', speech: 'mr-IN' },
  { code: 'es', label: 'Spanish', speech: 'es-ES' },
  { code: 'fr', label: 'French', speech: 'fr-FR' },
  { code: 'de', label: 'German', speech: 'de-DE' },
  { code: 'ar', label: 'Arabic', speech: 'ar-SA' },
  { code: 'zh', label: 'Chinese', speech: 'zh-CN' },
  { code: 'ja', label: 'Japanese', speech: 'ja-JP' },
];

export function languageByLabel(label) {
  return LANGUAGES.find((l) => l.label === label) || LANGUAGES[0];
}
