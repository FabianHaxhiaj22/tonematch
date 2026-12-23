"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { leavePhotoPage } from "@/features/analyze/runAnalysis";

/** The only page that may hold a photo. */
const PHOTO_STEP_ROUTE = "/analyze";

/**
 * As soon as the user is on any other page (a link, the browser's Back button), the photo is
 * released and a running scan is cancelled (SPEC §5, D-061). Renders nothing. Closing the tab
 * frees everything anyway.
 */
export function FlowLifecycle() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== PHOTO_STEP_ROUTE) leavePhotoPage();
  }, [pathname]);
  return null;
}
