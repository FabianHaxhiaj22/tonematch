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
