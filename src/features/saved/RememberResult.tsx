"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LockIcon } from "@/components/icons";
import { BUTTON_OUTLINE, BUTTON_TEXT } from "@/components/ui/buttons";
import { useT } from "@/i18n/useT";
import { findSame, MAX_SAVED, sameContent, type SavedContent, type SaveFailure } from "@/lib/saved";
import { rememberResult, useSavedResults } from "./savedStore";

/**
 * "Remember this result" on /results (M6c): opt-in, nothing is written before the click. Saves
 * the result's numbers and answers (never the photo) in this browser. Once the same result is
 * saved, the button gives way to "Saved in this browser" and a link to /my-results; changing an
 * answer makes a new result, so the button comes back.
 */
export function RememberResult({ content }: { content: SavedContent }) {
  const t = useT();
  const saved = useSavedResults();
  const isSaved = saved !== null && findSame(saved, content) !== null;
  const [failure, setFailure] = useState<{ content: SavedContent; reason: SaveFailure } | null>(
    null,
  );
  const failed = failure && sameContent(failure.content, content) ? failure.reason : null;
  const [justSaved, setJustSaved] = useState(false);
  const linkRef = useRef<HTMLAnchorElement>(null);

  // After the click the button is gone: move focus to the link that replaced it.
  useEffect(() => {
    if (justSaved && isSaved) linkRef.current?.focus();
  }, [justSaved, isSaved]);

  function remember() {
    const outcome = rememberResult(content);
    if (outcome.ok) {
      setFailure(null);
      setJustSaved(true);
    } else setFailure({ content, reason: outcome.reason });
  }

  return (
    <div data-testid="remember" className="border-l-2 border-accent pl-5">
      <div role="status">
        {isSaved && (
          <p className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-medium">{t("saved.remember.done")}</span>
            <Link
              ref={linkRef}
              href="/my-results"
              className={`${BUTTON_TEXT} inline-flex items-center`}
            >
              {t("saved.remember.open")}
            </Link>
          </p>
        )}
        {failed && (
          <p className="mb-3 border-l-2 border-accent pl-3">
            {t(failed === "full" ? "saved.remember.full" : "saved.remember.failed")}
          </p>
        )}
      </div>
      {!isSaved && (
        <button type="button" onClick={remember} className={BUTTON_OUTLINE}>
          {t("saved.remember.action")}
        </button>
      )}
      <p className="mt-3 flex gap-2 text-[0.8125rem] text-muted">
        <LockIcon className="mt-0.5 shrink-0" />
        <span>
          {t("saved.remember.note")} {t("saved.remember.limit", { max: MAX_SAVED })}
        </span>
      </p>
    </div>
  );
}
