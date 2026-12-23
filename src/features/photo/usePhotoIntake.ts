"use client";

import { useCallback, useState } from "react";
import {
  checkPhotoFile,
  exceedsPixelLimit,
  readImageSize,
  SNIFF_BYTES,
  type PhotoRejection,
} from "@/lib/image";
import { useFlowStore } from "@/store/flow";

/**
 * Takes a chosen or dropped file into the flow (SPEC §3): its type and pixel size are checked from
 * its bytes before anything is decoded (D-035, D-055), then kept in memory by the flow store. A rejected file leaves the
 * reason in `error`. Shared by the picker and the page-wide drop target, so both show the same
 * error in the same place. Nothing is uploaded.
 */
export function usePhotoIntake(onPicked?: () => void) {
  const setPhoto = useFlowStore((s) => s.setPhoto);
  const [error, setError] = useState<PhotoRejection | null>(null);

  const take = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      const { departures } = useFlowStore.getState();
      const read = async (start: number, length: number) =>
        new Uint8Array(await file.slice(start, start + length).arrayBuffer());
      let check: ReturnType<typeof checkPhotoFile>;
      let tooManyPixels = false;
      try {
        check = checkPhotoFile(file, await read(0, SNIFF_BYTES));
        if (check.ok) {
          const size = await readImageSize(check.format, read);
          tooManyPixels = size !== null && exceedsPixelLimit(size);
        }
      } catch {
        setError("unsupported");
        return;
      }
      if (!check.ok || tooManyPixels) {
        setError(check.ok ? "tooManyPixels" : check.reason);
        return;
      }
      // The user left the page while the file was being checked: don't keep it.
      if (useFlowStore.getState().departures !== departures) return;
      setError(null);
      setPhoto(file);
      onPicked?.();
    },
    [setPhoto, onPicked],
  );

  return { error, take };
}

export type PhotoIntake = ReturnType<typeof usePhotoIntake>;
