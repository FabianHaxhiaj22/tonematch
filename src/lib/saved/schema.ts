/**
 * The shape of one saved result (M6c), checked with Zod every time it is read back: localStorage
 * can be edited by hand, by an extension or by an older version of the app, so nothing read from
 * it is trusted. Strict: unknown keys are rejected, so an entry can only ever hold these numbers
 * and codes, and nothing that could carry an image (no free text, no URLs).
 */
import { z } from "../zod";
import type { ConfidenceNote } from "@/lib/analysis/confidence";
import { DEPTH_SCALE } from "@/lib/analysis/config";
import { QUIZ_ANSWERS } from "@/lib/analysis/undertone";
import { DEPTHS, UNDERTONES } from "@/lib/recommend/schema";
import { LAB_AB_LIMIT, LAB_L_MAX, SAVED_ID_MAX_LENGTH, SAVED_SCHEMA_VERSION } from "./config";

/** M4's note codes (the engine adds its own when the result is opened again). */
export const SAVED_NOTES = [
  "photoQuizDisagree",
  "lowPhotoConfidence",
  "noQuizAnswers",
] as const satisfies readonly ConfidenceNote[];

// Compile-time check that SAVED_NOTES lists every note M4 can produce.
type Missing<All, Listed> = Exclude<All, Listed> extends never ? true : never;
const _allNotes: Missing<ConfidenceNote, (typeof SAVED_NOTES)[number]> = true;
void _allNotes;

const Answer = z.enum(QUIZ_ANSWERS).optional();

export const SavedResultSchema = z
  .object({
    v: z.literal(SAVED_SCHEMA_VERSION),
    id: z
      .string()
      .min(1)
      .max(SAVED_ID_MAX_LENGTH)
      .regex(/^[A-Za-z0-9-]+$/),
    savedAt: z.iso.datetime(),
    undertone: z.enum(UNDERTONES),
    depth: z.enum(DEPTHS),
    mstApprox: z.int().min(1).max(10),
    confidence: z.number().min(0).max(1),
    skin: z
      .object({
        L: z.number().min(0).max(LAB_L_MAX),
        a: z.number().min(-LAB_AB_LIMIT).max(LAB_AB_LIMIT),
        b: z.number().min(-LAB_AB_LIMIT).max(LAB_AB_LIMIT),
      })
      .strict(),
    answers: z.object({ veins: Answer, daylight: Answer, metal: Answer, white: Answer }).strict(),
    notes: z.array(z.enum(SAVED_NOTES)).max(SAVED_NOTES.length),
  })
  .strict()
  // The label and the MST value come from the same DEPTH_SCALE row, so they can't disagree.
  // (Zod still runs this after a range error, so it must not assume a valid MST value.)
  .refine((r) => DEPTH_SCALE.some((row) => row.mst === r.mstApprox && row.label === r.depth), {
    message: "mstApprox does not belong to depth",
    path: ["mstApprox"],
  });

export type SavedResult = z.infer<typeof SavedResultSchema>;

/** What a result is made of: everything except the entry's own id, date and version. */
export type SavedContent = Omit<SavedResult, "v" | "id" | "savedAt">;
