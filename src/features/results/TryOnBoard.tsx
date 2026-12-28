"use client";

/**
 * The try-on board (M7.5d, D-044): the user's overall skin colour as a large surface, with up to
 * three metals or gemstones drawn on it side by side, so two metals can be compared directly
 * (yellow gold against silver, say). Below it, a tray of toggle buttons: every metal in results
 * order with its tier, then the first gemstones set in the top metal.
 *
 * Uses only `view.skinHex` (three numbers) and the data files' swatches, never the photo. The
 * pieces are decorative drawings; their names and tiers are visible text, and a polite status
 * line says what is on the board after each change. With reduced motion nothing slides in.
 */
import { useId, useState } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import type { ResultsView } from "@/lib/results";
import {
  metalStops,
  type Piece,
  type PieceKey,
  startingPieces,
  togglePiece,
  TRYON_MAX_PIECES,
  tryOnPieces,
} from "@/lib/tryon";
import { GEM_BOX, GEM_FACETS, GEM_OUTLINE, GEM_STROKE_OPACITY } from "./Swatches";

const key = (k: string) => k as MessageKey;

/** The drawing's box, and where the pendant hangs (viewBox units). */
const VIEW = 200;
const CHAIN = "M14 10 C34 118 166 118 186 10";
const PENDANT = { x: 100, y: 128 };
/** The gem's scale inside its round setting. */
const GEM_SCALE = 0.72;

export function TryOnBoard({ view }: { view: ResultsView }) {
  const t = useT();
  const id = useId();
  const pieces = tryOnPieces(view);
  const [board, setBoard] = useState<PieceKey[]>(() => startingPieces(view));
  const onBoard = board
    .map((k) => pieces.find((p) => p.key === k))
    .filter((p): p is Piece => p !== undefined);
  const metals = pieces.filter((p) => p.kind === "metal");
  const gems = pieces.filter((p) => p.kind === "gem");
  const setting = metals[0];
  const name = (p: Piece) => t(key(p.nameKey));

  const tierLabel = (p: Piece) =>
    p.tier ? t(key(`recommend.tiers.${p.tier}`)) : t("results.tryon.gem");

  const pick = (p: Piece) => (
    <button
      key={p.key}
      type="button"
      aria-pressed={board.includes(p.key)}
      data-piece={p.key}
      onClick={() => setBoard((b) => togglePiece(b, p.key, TRYON_MAX_PIECES))}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pr-4 pl-1.5 text-left text-sm aria-pressed:border-accent aria-pressed:shadow-[0_0_0_1px_var(--tm-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-[transform,border-color] motion-safe:hover:-translate-y-px"
    >
      <PieceIcon piece={p} id={`${id}-${p.key}-icon`} />
      <span>
        <span className="block leading-tight">{name(p)}</span>
        {p.tier && (
          <span className="block text-[0.75rem] leading-tight text-muted">{tierLabel(p)}</span>
        )}
      </span>
    </button>
  );

  return (
    <section aria-labelledby={`${id}-title`} className="mt-20" data-testid="tryon">
      <p className="eyebrow text-accent">{t("results.tryon.eyebrow")}</p>
      <h2
        id={`${id}-title`}
        className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
      >
        {t("results.tryon.title")}
      </h2>
      <p className="mt-3 max-w-2xl text-lg text-muted">{t("results.tryon.lede")}</p>

      {/* The board: the skin colour, a soft light from the top left, the pieces in columns. */}
      <div
        data-testid="tryon-board"
        data-skin={view.skinHex}
        aria-label={t("results.tryon.board")}
        role="group"
        className="relative isolate mt-6 grid min-h-[16rem] auto-cols-fr grid-flow-col overflow-hidden rounded-card shadow-card sm:min-h-[21rem]"
        style={{ backgroundColor: view.skinHex }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(90%_70%_at_30%_10%,rgb(255_255_255/0.22),transparent_60%),linear-gradient(180deg,transparent_60%,rgb(0_0_0/0.14))]"
        />
        {onBoard.length === 0 ? (
          <p className="relative grid place-items-center p-6 text-center">
            <span className="rounded-full bg-surface px-4 py-2 text-sm shadow-card">
              {t("results.tryon.empty")}
            </span>
          </p>
        ) : (
          onBoard.map((p) => (
            <figure
              key={p.key}
              data-on-board={p.key}
              className="relative m-0 grid place-items-center border-l border-white/20 px-2 pt-5 pb-16 first:border-l-0 motion-safe:animate-[tm-slot-in_0.5s_var(--tm-ease-out)]"
            >
              <Necklace piece={p} id={`${id}-${p.key}`} />
              <figcaption className="absolute bottom-3 left-1/2 max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-control bg-surface px-3 py-1.5 text-center text-[0.8125rem] leading-tight text-ink shadow-card">
                {name(p)}
                <span className="block text-[0.6875rem] text-accent sm:ml-1.5 sm:inline">
                  {tierLabel(p)}
                </span>
              </figcaption>
            </figure>
          ))
        )}
      </div>

      <p role="status" className="sr-only">
        {onBoard.length === 0
          ? t("results.tryon.emptyStatus")
          : t("results.tryon.onBoard", { items: onBoard.map(name).join(", ") })}
      </p>

      <div className="mt-5 grid gap-4">
        <div role="group" aria-labelledby={`${id}-metals`} className="flex flex-wrap gap-2">
          <p id={`${id}-metals`} className="eyebrow w-full text-accent">
            {t("results.tryon.metals")}
          </p>
          {metals.map(pick)}
        </div>
        {gems.length > 0 && setting && (
          <div role="group" aria-labelledby={`${id}-gems`} className="flex flex-wrap gap-2">
            <p id={`${id}-gems`} className="eyebrow w-full text-accent">
              {t("results.tryon.gems", { metal: name(setting) })}
            </p>
            {gems.map(pick)}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button
            type="button"
            onClick={() => setBoard([])}
            disabled={board.length === 0}
            className="min-h-11 text-sm text-ink underline decoration-line underline-offset-4 hover:decoration-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t("results.tryon.clear")}
          </button>
        </div>
      </div>
      <p className="mt-4 text-[0.8125rem] text-muted">{t("results.tryon.note")}</p>
    </section>
  );
}

/** An SVG gradient for a metal, from its data swatch (shade and highlight on top). */
function MetalGradient({ id, swatch }: { id: string; swatch: readonly string[] }) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
      {metalStops(swatch).map(([offset, color]) => (
        <stop key={`${offset}-${color}`} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
  );
}

/** A gemstone's faceted octagon, drawn at (x, y) with the given scale (same facets as GemShape). */
function Gem({ color, x, y, scale }: { color: string; x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <polygon points={GEM_OUTLINE} fill={color} />
      {GEM_FACETS.map((f) => (
        <polygon key={f.points} points={f.points} fill={f.fill} fillOpacity={f.opacity} />
      ))}
      <polygon points={GEM_OUTLINE} fill="none" stroke="#000" strokeOpacity={GEM_STROKE_OPACITY} />
    </g>
  );
}

/** A chain with a hoop pendant (a metal) or a stone in a round setting (a gemstone). */
function Necklace({ piece, id }: { piece: Piece; id: string }) {
  const grad = `${id}-metal`.replace(/[^A-Za-z0-9_-]/g, "_");
  const gemSize = GEM_BOX * GEM_SCALE;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      className="h-auto w-full max-w-[13.75rem] drop-shadow-[0_6px_8px_rgb(0_0_0/0.22)]"
    >
      <defs>
        <MetalGradient id={grad} swatch={piece.metalSwatch} />
      </defs>
      <path
        d={CHAIN}
        fill="none"
        stroke={`url(#${grad})`}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray="1 7.5"
      />
      <path d={CHAIN} fill="none" stroke={`url(#${grad})`} strokeWidth={2.2} />
      <circle
        cx={PENDANT.x}
        cy={PENDANT.y - 30}
        r={3.5}
        fill="none"
        stroke={`url(#${grad})`}
        strokeWidth={2}
      />
      {piece.gemSwatch ? (
        <>
          <circle cx={PENDANT.x} cy={PENDANT.y} r={gemSize / 2 + 4} fill={`url(#${grad})`} />
          <Gem
            color={piece.gemSwatch}
            x={PENDANT.x - gemSize / 2}
            y={PENDANT.y - gemSize / 2}
            scale={GEM_SCALE}
          />
        </>
      ) : (
        <circle
          cx={PENDANT.x}
          cy={PENDANT.y}
          r={22}
          fill="none"
          stroke={`url(#${grad})`}
          strokeWidth={7}
        />
      )}
    </svg>
  );
}

/** The tray button's small swatch: a metal disc or a gemstone. */
function PieceIcon({ piece, id }: { piece: Piece; id: string }) {
  const grad = id.replace(/[^A-Za-z0-9_-]/g, "_");
  return (
    <svg aria-hidden="true" focusable="false" width={28} height={28} viewBox="0 0 64 64">
      {piece.gemSwatch ? (
        <Gem color={piece.gemSwatch} x={0} y={0} scale={1} />
      ) : (
        <>
          <defs>
            <MetalGradient id={grad} swatch={piece.metalSwatch} />
          </defs>
          <circle cx={32} cy={32} r={30} fill={`url(#${grad})`} />
        </>
      )}
    </svg>
  );
}
