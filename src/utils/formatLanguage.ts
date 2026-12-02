const displayNames = new Intl.DisplayNames(["en"], {
  type: "language",
  fallback: "none",
});

const NON_ISO_LANGUAGES: Record<string, string> = {
  cn: "Cantonese",
  xx: "No Language",
} as const;

export const formatLanguage = (languageCode: string) =>
  NON_ISO_LANGUAGES[languageCode] ?? displayNames.of(languageCode) ?? "Unknown";
