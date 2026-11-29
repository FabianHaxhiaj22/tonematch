/**
 * Results page settings (M6b-2). The data itself is loaded once here: `loadRecommendData`
 * validates src/data/*.json with Zod, so a broken data file fails loudly instead of rendering
 * wrong advice.
 */
import { loadRecommendData } from "@/lib/recommend";

export const RECOMMEND_DATA = loadRecommendData();
