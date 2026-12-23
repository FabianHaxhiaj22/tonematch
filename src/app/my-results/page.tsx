import type { Metadata } from "next";
import { Suspense } from "react";
import { MyResultsPage } from "@/features/saved/MyResultsPage";

// English metadata until M8 adds locale routing.
export const metadata: Metadata = { title: "My results · ToneMatch" };

/**
 * /my-results (M6c). The saved results live in this browser only, so the page is drawn in the
 * browser; it reads old `?id=` links with useSearchParams, which needs a Suspense boundary when
 * the route is prerendered.
 */
export default function MyResults() {
  return (
    <Suspense fallback={null}>
      <MyResultsPage />
    </Suspense>
  );
}
