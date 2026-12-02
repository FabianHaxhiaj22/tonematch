/**
 * The plain tone sentence (M7.5, D-043), used wherever a tone is described:
 * "Warm undertone · Medium depth → yellow gold & rose gold suit you best".
 * Built from message keys only (tone.undertone.*, tone.depth.*, metals.*, tone.sentence.*), so
 * English and Albanian stay in step.
 */
import type { DepthLabel } from "@/lib/analysis/config";
import type { UndertoneLabel } from "@/lib/analysis/undertone";
import { joinNames, type ToneCaption } from "@/lib/landing/tone";
import type { Locale, MessageKey, translator } from "./messages";

type T = ReturnType<typeof translator>;

/** "Warm undertone" */
export const undertonePhrase = (t: T, undertone: UndertoneLabel) =>
  t(`tone.undertone.${undertone}` as MessageKey);

/** "Medium depth" */
export const depthPhrase = (t: T, depth: DepthLabel) => t(`tone.depth.${depth}` as MessageKey);

/** "Warm undertone · Medium depth" */
export const tonePair = (t: T, undertone: UndertoneLabel, depth: DepthLabel) =>
  `${undertonePhrase(t, undertone)} · ${depthPhrase(t, depth)}`;

/** Metal names in running text: lower case after the arrow ("yellow gold & rose gold"). */
export function metalList(t: T, locale: Locale, ids: readonly string[]): string {
  const names = ids.map((id) => t(`metals.${id}` as MessageKey).toLocaleLowerCase(locale));
  return joinNames(names, t("tone.and"));
}

export function toneSentence(t: T, locale: Locale, caption: ToneCaption): string {
  const undertone = undertonePhrase(t, caption.undertone);
  const depth = depthPhrase(t, caption.depth);
  if (caption.key === "tone.sentence.balanced") return t(caption.key, { undertone, depth });
  return t(caption.key, { undertone, depth, metals: metalList(t, locale, caption.metals) });
}

/**
 * The line under the results heading (M7.5): "Yellow gold & rose gold suit you best", or, when
 * no metals are named (neutral), "Gold and silver tones both suit you…".
 */
export function bestLine(t: T, locale: Locale, metals: readonly string[]): string {
  if (metals.length === 0) return t("results.best.balanced");
  const list = metalList(t, locale, metals);
  const capitalised = list.charAt(0).toLocaleUpperCase(locale) + list.slice(1);
  return t(metals.length === 1 ? "results.best.one" : "results.best.many", { metals: capitalised });
}
