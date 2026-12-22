"use client";

import { useReducedMotion } from "motion/react";
import { useRef } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";

type Person = { id: string; github: string };

/** The monogram tile sits this far (px) right of and below the pointer. */
const TILE_OFFSET_PX = 24;

/**
 * The team as huge name rows (redesign milestone 8). A square monogram tile follows the pointer
 * over a row (mouse only, not with reduced motion). The roles, bios, photos and links are
 * marked placeholders the owners fill in (`pnpm content:check` lists them); nothing is invented.
 */
export function TeamRows({ people }: { people: readonly Person[] }) {
  const t = useT();
  const reduced = useReducedMotion();
  const tiles = useRef<Record<string, HTMLSpanElement | null>>({});

  function follow(e: React.PointerEvent<HTMLLIElement>, id: string) {
    const tile = tiles.current[id];
    if (!tile || reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    tile.style.transform = `translate(${e.clientX - r.left + TILE_OFFSET_PX}px, ${e.clientY - r.top + TILE_OFFSET_PX}px)`;
    tile.style.opacity = "1";
  }
  return (
    <ul aria-label={t("about.people.label")} className="mt-8 border-b border-ink">
      {people.map((person) => {
        const k = (field: string) => `about.people.${person.id}.${field}` as MessageKey;
        const name = t(k("name"));
        const initials = name
          .split(" ")
          .map((w) => w[0])
          .join("");
        return (
          <li
            key={person.id}
            onPointerMove={(e) => follow(e, person.id)}
            onPointerLeave={() => {
              const tile = tiles.current[person.id];
              if (tile) tile.style.opacity = "0";
            }}
            className="relative grid gap-4 overflow-hidden border-t border-ink py-8 md:grid-cols-[1.4fr_1fr] md:items-end md:py-12"
          >
            <span
              ref={(el) => {
                tiles.current[person.id] = el;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10 hidden size-24 place-items-center bg-ink font-display text-3xl text-on-ink opacity-0 transition-opacity duration-300 md:grid"
            >
              {initials}
            </span>
            <h3 className="font-display text-[clamp(2.5rem,7vw,6.5rem)] leading-none tracking-[-0.03em]">
              {name}
            </h3>
            <div className="grid gap-2 text-[0.9375rem] text-muted">
              <p>{t(k("role"))}</p>
              <p>{t(k("bio"))}</p>
              <p data-placeholder>{t(k("photo"))}</p>
              <p className="flex flex-wrap items-center gap-x-5">
                <a
                  href={person.github}
                  className="inline-flex min-h-11 items-center text-ink underline underline-offset-4"
                >
                  {t("about.people.github")}
                  <span className="sr-only">: {name}</span>
                </a>
                <span>{t(k("links"))}</span>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
