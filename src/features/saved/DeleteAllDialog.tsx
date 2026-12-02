"use client";

import { useEffect, useId, useRef } from "react";
import { BUTTON_OUTLINE, BUTTON_PRIMARY } from "@/components/ui/buttons";
import { useT } from "@/i18n/useT";

/**
 * "Delete all saved results?" in a native modal <dialog> (M6c): the browser keeps focus inside
 * it and makes the rest of the page inert, Escape cancels, and focus returns to the button that
 * opened it. Cancel has the initial focus, so Enter right away deletes nothing.
 */
export function DeleteAllDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      // Escape: the browser fires "cancel" and closes the dialog; keep React's state in step.
      onCancel={onCancel}
      onClose={() => {
        if (open) onCancel();
      }}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-card border border-line bg-surface p-6 shadow-raised text-ink backdrop:bg-bg/80 md:p-8"
    >
      <h2 id={titleId} className="font-display text-[1.75rem] leading-tight font-normal">
        {t("saved.dialog.title")}
      </h2>
      <p id={bodyId} className="mt-3 text-muted">
        {t("saved.dialog.body")}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={cancelRef} type="button" onClick={onCancel} className={BUTTON_OUTLINE}>
          {t("saved.dialog.cancel")}
        </button>
        <button type="button" onClick={onConfirm} className={BUTTON_PRIMARY}>
          {t("saved.dialog.confirm")}
        </button>
      </div>
    </dialog>
  );
}
