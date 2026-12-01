"use client";

import { useT } from "@/i18n/useT";
import { MST_LICENCE_URL, MST_SOURCE_URL } from "./mst";

/**
 * Credit for the Monk Skin Tone Scale (D-039), wherever the scale is shown: the results page and
 * the guide (M6d). The citation and link texts come from the official source (see mst.ts).
 */
export function MstCredit({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <p className={`text-xs text-muted ${className}`}>
      {t("results.mst.credit")}{" "}
      <a href={MST_SOURCE_URL} className="whitespace-nowrap underline underline-offset-2">
        {t("results.mst.source")}
      </a>{" "}
      · {t("results.mst.licence")}{" "}
      <a
        href={MST_LICENCE_URL}
        rel="license"
        className="whitespace-nowrap underline underline-offset-2"
      >
        {t("results.mst.licenceName")}
      </a>
    </p>
  );
}
