"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { CONTAINER_NARROW } from "@/components/layout/container";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { BUTTON_TEXT } from "@/components/ui/buttons";
import { RECOMMEND_DATA } from "@/features/results/config";
import { ResultsView } from "@/features/results/ResultsView";
import { useT } from "@/i18n/useT";
import { buildSavedView, type SavedResult } from "@/lib/saved";
import { useLocaleStore } from "@/store/locale";
import { formatSavedAt, MY_RESULTS_PATH, OPEN_PARAM, savedResultHref } from "./config";
import { useOpenedId } from "./openedId";
import { SavedList } from "./SavedList";
import { useSavedResults } from "./savedStore";

/**
 * /my-results (M6c): the results saved in this browser. Without `#id=` it lists them; with one it
 * opens that result, rebuilt from its numbers through the same view as /results (with "Saved on
 * …" and "Back to my results" instead of the flow's step and "Start again"). Before hydration the
 * stored list isn't known (it lives in this browser only), so nothing is shown yet.
 */
export function MyResultsPage() {
  const saved = useSavedResults();
  const fromHash = useOpenedId();
  // An old `?id=` link: open it, and move the id behind `#` so a reload doesn't send it again.
  const fromQuery = useSearchParams().get(OPEN_PARAM);
  const id = fromQuery ?? fromHash;
  const ready = saved !== null;
  useEffect(() => {
    if (ready && fromQuery !== null) {
      window.history.replaceState(null, "", savedResultHref(fromQuery));
    }
  }, [ready, fromQuery]);
  if (saved === null) return null;
  if (id !== null) return <OpenedResult entry={saved.find((e) => e.id === id) ?? null} />;
  return <SavedList entries={saved} />;
}

function BackLink() {
  const t = useT();
  return (
    <Link href={MY_RESULTS_PATH} className={`${BUTTON_TEXT} inline-flex items-center`}>
      {t("saved.opened.back")}
    </Link>
  );
}

function OpenedResult({ entry }: { entry: SavedResult | null }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const view = useMemo(() => (entry ? buildSavedView(entry, RECOMMEND_DATA) : null), [entry]);
  // Next doesn't scroll for a `#` that names no element, so start the result at the top.
  useEffect(() => {
    // In braces: scrollTo returns a promise in some browsers, which React would call as cleanup.
    window.scrollTo?.({ top: 0, behavior: "instant" });
  }, []);

  if (!entry || !view) {
    return (
      <div className={`${CONTAINER_NARROW} py-12 md:py-20`}>
        <p className="eyebrow text-accent">{t("saved.page.title")}</p>
        <h1 className="mt-3 mb-6 font-display text-[clamp(2.5rem,6vw,4rem)] leading-none font-normal">
          {t("saved.opened.notFound.title")}
        </h1>
        <p className="max-w-xl text-lg text-muted">{t("saved.opened.notFound.body")}</p>
        <div className="mt-6">
          <BackLink />
        </div>
      </div>
    );
  }

  return (
    <MotionRoot>
      <ResultsView
        view={view}
        eyebrow={t("saved.opened.savedOn", { date: formatSavedAt(entry.savedAt, locale) })}
        endAction={<BackLink />}
      />
    </MotionRoot>
  );
}
