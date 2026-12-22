"use client";

import { useCallback, useState } from "react";
import { checkPhotoFile, SNIFF_BYTES, type PhotoRejection } from "@/lib/image";
import { useFlowStore } from "@/store/flow";

/**
 * Takes a chosen or dropped file into the flow (SPEC §3): checked by its first bytes before
 * anything is decoded (D-035), then kept in memory by the flow store. A rejected file leaves the
 * reason in `error`. Shared by the picker and the page-wide drop target, so both show the same
 * error in the same place. Nothing is uploaded.
 */
export function usePhotoIntake(onPicked?: () => void) {
  const setPhoto = useFlowStore((s) => s.setPhoto);
  const [error, setError] = useState<PhotoRejection | null>(null);

  const take = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      let head: Uint8Array;
      try {
        head = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
      } catch {
        setError("unsupported");
        return;
      }
      const check = checkPhotoFile(file, head);
      if (!check.ok) {
        setError(check.reason);
        return;
      }
      setError(null);
      setPhoto(file);
      onPicked?.();
    },
    [setPhoto, onPicked],
  );

  return { error, take };
}

export type PhotoIntake = ReturnType<typeof usePhotoIntake>;
