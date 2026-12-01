"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAnalysisStore } from "@/store/analysis";
import { isFlowRoute, useFlowStore } from "@/store/flow";

/** The only page that may hold an analysed photo (for the optional white-paper step, M7). */
const PHOTO_STEP_ROUTE = "/analyze";

/**
 * Clears the flow's photo (and revokes its object URL) as soon as the user is on a page outside
 * the flow, e.g. back on the landing page (SPEC §5: the image is discarded after use). An
 * analysed photo, kept only for the optional white-paper step, is also released as soon as the
 * user is anywhere but /analyze (D-042). Renders nothing. Closing the tab frees everything anyway.
 */
export function FlowLifecycle() {
  const pathname = usePathname();
  useEffect(() => {
    const flow = useFlowStore.getState();
    if (!isFlowRoute(pathname)) {
      flow.clearPhoto();
      return;
    }
    const status = useAnalysisStore.getState().phase.status;
    if (pathname !== PHOTO_STEP_ROUTE && (status === "done" || status === "review")) {
      flow.clearPhoto();
    }
  }, [pathname]);
  return null;
}
