/** Saved results pages (M6c): display settings. Storage settings are in src/lib/saved/config.ts. */
import type { Locale } from "@/i18n/messages";

/** BCP 47 locales for dates: British English (day month year) and Albanian (Albania). */
export const DATE_LOCALES: Record<Locale, string> = { en: "en-GB", sq: "sq-AL" };

/** Date and time of a saved result, e.g. "29 November 2026 at 14:05" / "29 nëntor 2026 në 14:05". */
export const DATE_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: "long", timeStyle: "short" };

/** The page that lists them, and the query parameter that opens one. */
export const MY_RESULTS_PATH = "/my-results";
export const OPEN_PARAM = "id";

/** Link to one saved result. */
export function savedResultHref(id: string): string {
  return `${MY_RESULTS_PATH}?${new URLSearchParams({ [OPEN_PARAM]: id })}`;
}

export function formatSavedAt(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], DATE_FORMAT).format(new Date(iso));
}
