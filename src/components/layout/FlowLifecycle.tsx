"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { leavePhotoPage } from "@/features/analyze/runAnalysis";
import { useFlowStore } from "@/store/flow";

/** The only page that may hold a photo. */
const PHOTO_STEP_ROUTE = "/analyze";
const HOME_ROUTE = "/";

/**
 * As soon as the user is on any other page (a link, the browser's Back button), the photo is
 * released and a running scan is cancelled (SPEC §5, D-061). Going back to the main screen from the
 * photo step also forgets what was read from the photo, and starting from the main screen always
 * starts with a new photo (D-063). From the questions or the result, the numbers stay, so the Back
 * button still works. Renders nothing. Closing the tab frees everything anyway.
 */
export function FlowLifecycle() {
  const pathname = usePathname();
  const previous = useRef<string | null>(null);
  // Before paint, so the old report never shows for a moment.
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (pathname !== PHOTO_STEP_ROUTE) leavePhotoPage();
    const { photo, chooseAnother } = useFlowStore.getState();
    const gaveUp = from === PHOTO_STEP_ROUTE && pathname === HOME_ROUTE;
    const startsAgain = from === HOME_ROUTE && pathname === PHOTO_STEP_ROUTE && !photo;
    if (gaveUp || startsAgain) chooseAnother();
  }, [pathname]);
  return null;
}
