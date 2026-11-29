/** Saved results (M6c): numbers-only entries in this browser's storage, validated on read. */
export { MAX_SAVED, SAVED_SCHEMA_VERSION, SAVED_STORAGE_KEY } from "./config";
export { SAVED_NOTES, SavedResultSchema, type SavedContent, type SavedResult } from "./schema";
export {
  contentOf,
  deleteAllSaved,
  deleteSaved,
  findSame,
  findSaved,
  listSaved,
  parseSaved,
  sameContent,
  saveResult,
  type SaveFailure,
  type SaveOutcome,
  type StorageLike,
} from "./storage";
export { buildSavedView, savedInput, toSavedContent } from "./result";
