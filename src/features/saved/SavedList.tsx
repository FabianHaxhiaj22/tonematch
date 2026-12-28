"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LockIcon } from "@/components/icons";
import { CONTAINER } from "@/components/layout/container";
import { BUTTON_OUTLINE, BUTTON_PRIMARY, BUTTON_TEXT } from "@/components/ui/buttons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { labToSrgb, rgbToHex } from "@/lib/color";
import { toPercent } from "@/lib/results";
import { MAX_SAVED, type SavedResult } from "@/lib/saved";
import { useLocaleStore } from "@/store/locale";
import { formatSavedAt, savedResultHref } from "./config";
import { DeleteAllDialog } from "./DeleteAllDialog";
import { forgetAllResults, forgetResult } from "./savedStore";

type Status = "deleted" | "allDeleted" | "failed" | null;

const STATUS_KEYS: Record<Exclude<Status, null>, MessageKey> = {
  deleted: "saved.page.deleted",
  allDeleted: "saved.page.allDeleted",
  failed: "saved.page.failed",
};

/**
 * The list on /my-results (M6c), newest first: date and time, undertone · depth, confidence and
 * a small skin swatch, with Open and Delete. Deleting one needs no confirmation (it's announced,
 * and focus moves to the next row); deleting all asks first, in a dialog.
 */
export function SavedList({ entries }: { entries: SavedResult[] }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const [status, setStatus] = useState<Status>(null);
  const [confirming, setConfirming] = useState(false);
  /** After a delete: the row position that should get focus next (-1: the heading). */
  const focusAt = useRef<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // The deleted row's buttons are gone: once the list has re-rendered, focus the Delete button
  // now at the same position (or the last one), or the heading when the list is empty.
  useEffect(() => {
    const at = focusAt.current;
    if (at === null) return;
    focusAt.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("[data-delete]");
    const target = buttons?.length ? buttons[Math.min(Math.max(at, 0), buttons.length - 1)] : null;
    (target ?? headingRef.current)?.focus();
  });

  function remove(id: string, index: number) {
    const ok = forgetResult(id);
    setStatus(ok ? "deleted" : "failed");
    if (ok) focusAt.current = index;
  }

  function removeAll() {
    setConfirming(false);
    const ok = forgetAllResults();
    setStatus(ok ? "allDeleted" : "failed");
    if (ok) focusAt.current = -1;
  }

  return (
    <div className={`${CONTAINER} py-12 md:py-20`}>
      <div className="max-w-3xl">
        <p className="eyebrow text-accent">{t("saved.page.eyebrow")}</p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-display text-[clamp(2.5rem,6vw,4rem)] leading-none font-normal focus:outline-none"
        >
          {t("saved.page.title")}
        </h1>
        <p className="mt-6 flex max-w-xl gap-2 text-muted">
          <LockIcon className="mt-1 shrink-0" />
          <span>
            {t("saved.page.note")} {t("saved.remember.limit", { max: MAX_SAVED })}
          </span>
        </p>

        <p role="status" className="mt-6 min-h-6 font-medium">
          {status && t(STATUS_KEYS[status])}
        </p>

        {entries.length === 0 ? (
          <div className="mt-4">
            <h2 className="font-display text-[1.75rem] leading-tight font-normal">
              {t("saved.page.empty.title")}
            </h2>
            <p className="mt-3 max-w-xl text-muted">{t("saved.page.empty.body")}</p>
            <div className="mt-6">
              <Link href="/analyze" className={BUTTON_PRIMARY}>
                {t("results.empty.action")}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h2 className="sr-only">{t("saved.page.listLabel")}</h2>
            <ul ref={listRef} className="mt-4 border-t border-line">
              {entries.map((entry, index) => {
                const date = formatSavedAt(entry.savedAt, locale);
                return (
                  <li
                    key={entry.id}
                    data-saved-id={entry.id}
                    className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-5"
                  >
                    <span
                      aria-hidden="true"
                      className="block size-12 shrink-0 rounded-full border border-line p-0.5"
                    >
                      <span
                        className="block size-full rounded-full"
                        style={{ backgroundColor: rgbToHex(labToSrgb(entry.skin)) }}
                      />
                    </span>
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="font-medium">
                        <time dateTime={entry.savedAt}>{date}</time>
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {t(`undertone.${entry.undertone}` as MessageKey)} ·{" "}
                        {t(`depth.${entry.depth}` as MessageKey)} ·{" "}
                        {t("saved.page.confidence", { value: toPercent(entry.confidence) })}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Link
                        href={savedResultHref(entry.id)}
                        aria-label={t("saved.page.openLabel", { date })}
                        className={BUTTON_OUTLINE}
                      >
                        {t("saved.page.open")}
                      </Link>
                      <button
                        type="button"
                        data-delete
                        aria-label={t("saved.page.deleteLabel", { date })}
                        onClick={() => remove(entry.id, index)}
                        className={`${BUTTON_TEXT} min-w-11`}
                      >
                        {t("saved.page.delete")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-8">
              <button type="button" onClick={() => setConfirming(true)} className={BUTTON_TEXT}>
                {t("saved.page.deleteAll")}
              </button>
            </div>
            <DeleteAllDialog
              open={confirming}
              onCancel={() => setConfirming(false)}
              onConfirm={removeAll}
            />
          </>
        )}
      </div>
    </div>
  );
}
