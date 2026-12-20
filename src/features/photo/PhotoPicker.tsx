"use client";

import { useId } from "react";
import { UploadIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import { MAX_PHOTO_BYTES, PHOTO_ACCEPT_ATTRIBUTE } from "@/lib/image";
import { useFileDrag } from "./useFileDrag";
import { usePhotoIntake, type PhotoIntake } from "./usePhotoIntake";

const BYTES_PER_MB = 1024 * 1024;

/**
 * Photo upload (SPEC §3): a native file input (keyboard and screen-reader support, opens the
 * phone's photo picker) styled as a button, plus a drop zone. The file is checked by its first
 * bytes before anything is decoded (D-035). An accepted file goes to the flow store, in memory
 * only; nothing is uploaded. Errors are announced through a live region and rise in gently.
 *
 * On /analyze the page shares one `intake` and one drag state with the stage beside it, so a file
 * dragged anywhere over the page lights up both and a rejection shows in the same place. Used
 * alone it looks after both itself.
 */
export function PhotoPicker({
  onPicked,
  intake: shared,
  dragging: sharedDragging,
}: {
  onPicked?: () => void;
  intake?: PhotoIntake;
  dragging?: boolean;
}) {
  const t = useT();
  const own = usePhotoIntake(onPicked);
  const intake = shared ?? own;
  const ownDragging = useFileDrag(!shared, own.take);
  const dragging = shared ? !!sharedDragging : ownDragging;
  const { error, take } = intake;
  const id = useId();
  const inputId = `${id}-input`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div
      data-dragging={dragging || undefined}
      className={`relative border bg-surface p-6 transition-[transform,border-color,background-color] duration-300 ease-out motion-reduce:transition-none sm:p-7 ${dragging ? "scale-[1.015] border-ink bg-sunken" : "border-line"} before:pointer-events-none before:absolute before:inset-2 before:border before:border-dashed before:transition-colors before:duration-300 ${dragging ? "before:border-ink" : "before:border-line"}`}
    >
      <div className="relative flex flex-wrap items-center gap-x-5 gap-y-4">
        <input
          id={inputId}
          type="file"
          accept={PHOTO_ACCEPT_ATTRIBUTE}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-invalid={error ? true : undefined}
          className="peer sr-only"
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = ""; // allow picking the same file again
          }}
        />
        <label
          htmlFor={inputId}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 bg-ink px-7 text-sm font-medium tracking-[0.14em] text-on-ink uppercase peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus"
        >
          <UploadIcon />
          {t("photo.choose")}
        </label>
        <span className={dragging ? "font-medium text-ink" : "text-muted"}>
          {dragging ? t("photo.dropHere") : t("photo.drop")}
        </span>
      </div>
      <p id={hintId} className="relative mt-3.5 text-[0.8125rem] text-muted">
        {t("photo.hint")}
      </p>
      {/* Always in the DOM (empty when there's no error) so screen readers announce changes. */}
      <p
        id={errorId}
        role="alert"
        className="relative mt-3 border-l-2 border-accent pl-3 text-sm text-ink empty:mt-0 empty:border-0 empty:pl-0"
      >
        {error && (
          <span key={error} className="tm-rise block">
            {t(`photo.errors.${error}`, { max: Math.round(MAX_PHOTO_BYTES / BYTES_PER_MB) })}
          </span>
        )}
      </p>
    </div>
  );
}
