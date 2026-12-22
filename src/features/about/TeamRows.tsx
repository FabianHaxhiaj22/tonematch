"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";

type Person = {
  id: string;
  photo: string;
  links: readonly { site: "github" | "huggingface" | "kaggle"; href: string }[];
};

/** The photo tile sits this far (px) right of and below the pointer, or right of the name. */
const TILE_OFFSET_PX = 24;

/** Where the photo is a tile over the row; elsewhere it sits next to the name (the classes below). */
const TILE_MEDIA = "(min-width: 48rem) and (pointer: fine)";

/**
 * The team as huge name rows (redesign milestone 8). With a mouse on a wide screen the person's
 * photo is a tile that follows the pointer over their row; it stands still beside the name on
 * keyboard focus, and on hover with reduced motion. On phones and touch screens the photo is
 * always shown next to the name. One image per person serves both, so it is read once.
 */
export function TeamRows({ people }: { people: readonly Person[] }) {
  const t = useT();
  const reduced = useReducedMotion();
  const tiles = useRef<Record<string, HTMLImageElement | null>>({});
  const names = useRef<Record<string, HTMLSpanElement | null>>({});

  function show(id: string, x: number, y: number) {
    const tile = tiles.current[id];
    if (!tile) return;
    tile.style.transform = `translate(${x}px, ${y}px)`;
    tile.style.opacity = "1";
  }

  function hide(id: string) {
    const tile = tiles.current[id];
    if (!tile) return;
    tile.style.opacity = "";
    tile.style.transform = "";
  }

  /** The still tile: right of the name, their bottoms level, never outside the row. */
  function showBesideName(row: HTMLElement, id: string) {
    const tile = tiles.current[id];
    const name = names.current[id];
    if (!tile || !name || !window.matchMedia?.(TILE_MEDIA).matches) return;
    const r = row.getBoundingClientRect();
    const n = name.getBoundingClientRect();
    const x = Math.min(n.right - r.left + TILE_OFFSET_PX, r.width - tile.offsetWidth);
    show(id, x, Math.max(0, n.bottom - r.top - tile.offsetHeight));
  }

  function follow(e: React.PointerEvent<HTMLLIElement>, id: string) {
    const tile = tiles.current[id];
    if (!tile || e.pointerType !== "mouse" || !window.matchMedia?.(TILE_MEDIA).matches) return;
    if (reduced) return showBesideName(e.currentTarget, id);
    const r = e.currentTarget.getBoundingClientRect();
    // Kept inside the row (which clips), so a face is never cut off.
    const x = Math.min(e.clientX - r.left + TILE_OFFSET_PX, r.width - tile.offsetWidth);
    const y = Math.min(e.clientY - r.top + TILE_OFFSET_PX, r.height - tile.offsetHeight);
    show(id, x, y);
  }
  return (
    <ul aria-label={t("about.people.label")} className="mt-8 border-b border-ink">
      {people.map((person) => {
        const k = (field: string) => `about.people.${person.id}.${field}` as MessageKey;
        const name = t(k("name"));
        return (
          <li
            key={person.id}
            onPointerMove={(e) => follow(e, person.id)}
            onPointerLeave={() => hide(person.id)}
            onFocus={(e) => {
              if (e.target.matches(":focus-visible")) showBesideName(e.currentTarget, person.id);
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) hide(person.id);
            }}
            className="relative grid gap-4 overflow-hidden border-t border-ink py-8 md:grid-cols-[1.4fr_1fr] md:items-end md:py-12"
          >
            <div className="flex items-center gap-4">
              <Image
                ref={(el) => {
                  tiles.current[person.id] = el;
                }}
                src={person.photo}
                alt={name}
                width={480}
                height={480}
                unoptimized
                className="size-20 shrink-0 object-cover md:pointer-fine:pointer-events-none md:pointer-fine:absolute md:pointer-fine:top-0 md:pointer-fine:left-0 md:pointer-fine:z-10 md:pointer-fine:size-36 md:pointer-fine:opacity-0 md:pointer-fine:transition-opacity md:pointer-fine:duration-300"
              />
              <h3 className="font-display text-[clamp(2.5rem,7vw,6.5rem)] leading-none tracking-[-0.03em]">
                <span
                  ref={(el) => {
                    names.current[person.id] = el;
                  }}
                >
                  {name}
                </span>
              </h3>
            </div>
            <div className="grid gap-2 text-[0.9375rem] text-muted">
              <p>{t(k("role"))}</p>
              <p>{t(k("bio"))}</p>
              <p className="flex flex-wrap items-center gap-x-5">
                {person.links.map(({ site, href }) => (
                  <a
                    key={site}
                    href={href}
                    className="inline-flex min-h-11 items-center text-ink underline underline-offset-4"
                  >
                    {t(`about.people.${site}`)}
                    <span className="sr-only">: {name}</span>
                  </a>
                ))}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
