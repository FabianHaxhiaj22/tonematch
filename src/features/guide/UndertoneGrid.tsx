"use client";

import { useState } from "react";
import { bestLine } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import type { MessageKey } from "@/i18n/messages";
import { DEPTH_TONES } from "@/lib/landing/config";
import { toneHex, toneLab } from "@/lib/landing/tone";
import { topMetals, UNDERTONE_COLUMNS, type UndertoneColumn } from "@/lib/guide";
import metalsFile from "@/data/metals.json";
import { useLocaleStore } from "@/store/locale";

/** Undertone slider value (−1 cool … +1 warm) for each row. */
const ROW_UNDERTONE: Record<UndertoneColumn, number> = { cool: -1, neutral: 0, warm: 1 };
/** How many metals the readout names for the cool and warm rows. */
const NAMED_METALS = 2;
const STEPS = DEPTH_TONES.length - 1;

/**
 * Chapter 1's grid (redesign milestone 6): three undertones by six depths, each cell an
 * illustrative skin colour from the landing page's colour model. Point at a cell, tap it or move
 * with the arrow keys to read what it is and which metals the data favours for that row. Colours
 * are illustrations, not measurements.
 */
export function UndertoneGrid() {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const [at, setAt] = useState<[number, number]>([2, 2]);
  const [row, col] = at;
  const undertone = UNDERTONE_COLUMNS[row]!;
  const named =
    undertone === "neutral" ? [] : topMetals(metalsFile.metals, undertone, NAMED_METALS);
  const label = (r: number, c: number) =>
    `${t(`undertone.${UNDERTONE_COLUMNS[r]!}` as MessageKey)} · ${t(`depth.${DEPTH_TONES[c]!.depth}` as MessageKey)}`;

  function onKey(e: React.KeyboardEvent, r: number, c: number) {
    const move: Record<string, [number, number]> = {
      ArrowRight: [r, Math.min(STEPS, c + 1)],
      ArrowLeft: [r, Math.max(0, c - 1)],
      ArrowDown: [Math.min(2, r + 1), c],
      ArrowUp: [Math.max(0, r - 1), c],
    };
    const next = move[e.key];
    if (!next) return;
    e.preventDefault();
    setAt(next);
    document.getElementById(`grid-${next[0]}-${next[1]}`)?.focus();
  }

  return (
    <div className="mt-12" data-testid="undertone-grid">
      <h3 className="font-display text-[1.625rem] font-medium">{t("guide.grid.title")}</h3>
      <p className="mt-2 text-sm text-muted">{t("guide.grid.hint")}</p>
      <div role="grid" aria-label={t("guide.grid.title")} className="mt-6 grid gap-px bg-line">
        {UNDERTONE_COLUMNS.map((u, r) => (
          <div role="row" key={u} className="grid grid-cols-6 gap-px">
            {DEPTH_TONES.map((_, c) => (
              <button
                key={c}
                id={`grid-${r}-${c}`}
                role="gridcell"
                type="button"
                tabIndex={r === row && c === col ? 0 : -1}
                aria-label={label(r, c)}
                aria-selected={r === row && c === col}
                onMouseEnter={() => setAt([r, c])}
                onFocus={() => setAt([r, c])}
                onClick={() => setAt([r, c])}
                onKeyDown={(e) => onKey(e, r, c)}
                style={{ background: toneHex(toneLab(c / STEPS, ROW_UNDERTONE[u])) }}
                className="aspect-[4/3] min-h-11 outline-offset-[-4px] transition-transform duration-300 hover:scale-[1.04] aria-selected:outline aria-selected:outline-2 aria-selected:outline-white"
              />
            ))}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-5 font-display text-2xl">
        {label(row, col)}
      </p>
      <p className="mt-1 text-muted">{bestLine(t, locale, named)}</p>
    </div>
  );
}
