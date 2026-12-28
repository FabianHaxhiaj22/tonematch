"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { LockIcon } from "@/components/icons";
import { useInView } from "@/components/motion/useInView";
import { Button } from "@/components/ui/Button";
import { undertonePhrase } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import type { MessageKey } from "@/i18n/messages";
import { SCAN_SKIN } from "@/lib/landing/config";
import { readTone, toneHex, toneLab, type Rankings } from "@/lib/landing/tone";
import { syntheticFace } from "@/lib/mannequin";
import { FaceMesh, samplePoints } from "./FaceMesh";

/** How far (px of scroll) the two headline halves have moved apart, per px scrolled. */
const HEADLINE_SLIDE = 0.45;
/** The mesh drifts down and fades while the hero scrolls away. */
const MESH_DRIFT = 0.35;
const MESH_FADE_BY = 0.9;
/** From here up the headline and the mesh move with the scroll (Tailwind's `lg`). */
const WIDE_QUERY = "(min-width: 1024px)";
/** Pointer tilt of the mesh at the screen's edge, degrees. */
const TILT_Y_DEG = 16;
const TILT_X_DEG = 12;

/** Sample colours sit a little either side of the mannequin's depth (illustration only). */
const SAMPLE_SHADE = { forehead: -0.05, leftCheek: 0, rightCheek: 0.02 } as const;
const SAMPLE_AT_MS = { forehead: 1300, leftCheek: 2000, rightCheek: 2300 } as const;

/**
 * Landing section 1: full-bleed skin colour, the face mesh, a scan line, three skin samples, a
 * readout and the call to action. The mesh tilts with the pointer; the headline halves slide
 * apart as the page scrolls. The readout is the app's own rules applied to the illustration's
 * colour, labelled as an example. On phones the mesh leaves room for the button on the first screen. Text is ink on the skin colour (contrast), not white.
 */
export function LandingHero({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const reduced = useReducedMotion();
  const hero = useRef<HTMLElement>(null);
  const mesh = useRef<HTMLDivElement>(null);
  const active = useInView(hero, { once: false, amount: 0.05 });

  const example = useMemo(() => {
    const lab = toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone);
    const reading = readTone(lab, rankings);
    const samples = samplePoints(syntheticFace());
    const shade = (id: keyof typeof SAMPLE_SHADE) =>
      toneHex(toneLab(SCAN_SKIN.depth + SAMPLE_SHADE[id], SCAN_SKIN.undertone));
    return { skin: toneHex(lab), reading, samples, shade };
  }, [rankings]);
  const { reading, samples } = example;
  const bestMetal = reading.metals[0]!.id;

  // Scroll and pointer effects write CSS variables directly: no React render per frame.
  useEffect(() => {
    const el = hero.current;
    if (!el || reduced || !active) return;
    // Phones have no use for them (the hero is a plain column there), and restyling the mesh on
    // every scrolled frame is what they can least afford.
    const wide = window.matchMedia?.(WIDE_QUERY);
    let frame = 0;
    const apply = () => {
      frame = 0;
      if (wide && !wide.matches) return;
      const y = window.scrollY;
      const k = Math.min(y / window.innerHeight, 1);
      el.style.setProperty("--ax", `${-y * HEADLINE_SLIDE}px`);
      el.style.setProperty("--bx", `${y * HEADLINE_SLIDE}px`);
      el.style.setProperty("--my", `${y * MESH_DRIFT}px`);
      el.style.setProperty("--mo", String(1 - k * MESH_FADE_BY));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [reduced, active]);

  function tilt(e: React.PointerEvent<HTMLElement>) {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    mesh.current?.style.setProperty("--ry", `${(x * TILT_Y_DEG).toFixed(2)}deg`);
    mesh.current?.style.setProperty("--rx", `${(-y * TILT_X_DEG).toFixed(2)}deg`);
  }
  function untilt() {
    mesh.current?.style.setProperty("--ry", "0deg");
    mesh.current?.style.setProperty("--rx", "0deg");
  }

  const stats: [MessageKey, string][] = [
    ["home.readout.undertone", undertonePhrase(t, reading.undertone)],
    ["home.readout.depth", t(`depth.${reading.depth}` as MessageKey)],
    ["home.readout.metal", t(`metals.${bestMetal}` as MessageKey)],
  ];
  const chip = (id: keyof typeof SAMPLE_SHADE, side: "left" | "right") => {
    const p = samples[id];
    const at = { "--at": `${SAMPLE_AT_MS[id]}ms` } as CSSProperties;
    return (
      <div
        key={id}
        className="tm-pop absolute"
        style={{ left: `${(p.x / samples.aspect) * 100}%`, top: `${p.y * 100}%`, ...at }}
      >
        <span
          className="absolute size-3.5 -translate-1/2 rounded-full border-2 border-white"
          style={{ background: example.shade(id) }}
        />
        <span
          className={`absolute top-0 flex -translate-y-1/2 items-center gap-1.5 bg-white py-1 pr-2 pl-1 text-[0.625rem] font-semibold tracking-[0.1em] w-max max-w-[6.75rem] leading-tight text-ink uppercase sm:max-w-none ${side === "left" ? "right-4 flex-row-reverse pr-1 pl-2" : "left-4"}`}
        >
          <i className="block size-3 shrink-0" style={{ background: example.shade(id) }} />
          {t(`home.scan.${id}.title` as MessageKey)}
        </span>
      </div>
    );
  };

  return (
    <section
      ref={hero}
      aria-labelledby="hero-title"
      data-active={active}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      style={{ "--skin": example.skin } as CSSProperties}
      className="relative isolate flex min-h-[max(40rem,100svh)] flex-col overflow-hidden bg-[var(--skin)] px-5 pt-28 pb-8 text-ink before:pointer-events-none before:absolute before:-inset-[20%] before:-z-10 before:bg-[radial-gradient(50%_45%_at_50%_35%,rgb(255_236_220/0.5),transparent_70%),radial-gradient(60%_50%_at_85%_100%,rgb(70_35_18/0.4),transparent_70%)] lg:block lg:px-0 lg:pt-0 lg:pb-0"
    >
      <h1
        id="hero-title"
        className="display-hero relative z-10 text-[clamp(2rem,10.5vw,3.75rem)] leading-[0.98] tracking-[-0.025em] lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-[72px] lg:bottom-0 lg:text-[clamp(3rem,7.6vw,7.75rem)]"
      >
        <span className="block lg:absolute lg:top-[clamp(2rem,7vh,5.5rem)] lg:left-[clamp(1.25rem,4.5vw,4rem)] lg:translate-x-[var(--ax,0px)]">
          {t("landing.hero.titleStart")}
        </span>{" "}
        <em className="block lg:absolute lg:right-[clamp(1.25rem,4.5vw,4rem)] lg:bottom-[clamp(10rem,24vh,15rem)] lg:translate-x-[var(--bx,0px)]">
          {t("landing.hero.titleEmphasis")}
        </em>
      </h1>

      <div
        ref={mesh}
        className="relative mx-auto my-6 flex h-[clamp(10rem,100svh-22.5rem,15rem)] w-full md:h-[clamp(10rem,100svh-25rem,24rem)] items-center justify-center [perspective:1100px] lg:absolute lg:inset-x-0 lg:top-10 lg:bottom-20 lg:my-0 lg:h-auto lg:translate-y-[var(--my,0px)] lg:opacity-[var(--mo,1)]"
      >
        {/* The drawing has empty space above and below the face (54% of its height). On phones it is
            drawn larger and moved up, so that the face alone fills the room there is. */}
        <div className="absolute top-[-27.5%] aspect-[3/4] h-[185%] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] [transition:transform_700ms_var(--tm-ease-out)] lg:relative lg:top-0 lg:h-[min(86vh,48.75rem)]">
          <FaceMesh className="absolute inset-0 size-full overflow-visible" />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[15%] bottom-[31%] overflow-hidden lg:inset-0"
          >
            <div className="tm-scan-line absolute inset-0" />
          </div>
          <div aria-hidden="true" className="absolute inset-0">
            {chip("forehead", "right")}
            {chip("leftCheek", "left")}
            {chip("rightCheek", "right")}
          </div>
        </div>
      </div>

      <div className="relative z-10 order-1 mt-8 grid gap-1 lg:mt-0 lg:absolute lg:top-[calc(72px+clamp(2rem,7vh,5.5rem))] lg:right-[clamp(1.25rem,4.5vw,4rem)] lg:justify-items-end lg:text-right">
        <p className="eyebrow">{t("home.hero.example")}</p>
        <dl className="mt-2 grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-3.5">
          {stats.map(([label, value], i) => (
            <div
              key={label}
              className="tm-pop"
              style={{ "--at": `${2900 + i * 180}ms` } as CSSProperties}
            >
              <dt className="eyebrow">{t(label)}</dt>
              <dd className="mt-1 font-display text-[clamp(1.0625rem,1.8vw,1.625rem)] leading-tight">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="relative z-10 flex flex-col items-start gap-5 lg:absolute lg:bottom-[clamp(1.75rem,5vh,3.5rem)] lg:left-[clamp(1.25rem,4.5vw,4rem)] lg:max-w-[min(40rem,55vw)] lg:flex-row lg:items-center lg:gap-7 lg:pt-0">
        <div className="order-1 lg:order-none">
          <p className="max-w-[26em] text-[0.9375rem]">{t("landing.hero.lede")}</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-medium">
            <LockIcon className="shrink-0" />
            {t("landing.hero.privacy")}
          </p>
        </div>
        <Button href="/analyze" className="shrink-0">
          {t("home.hero.cta")}
        </Button>
      </div>
      <p
        aria-hidden="true"
        className="eyebrow absolute right-[clamp(1.25rem,4.5vw,4rem)] bottom-[clamp(1.75rem,5vh,3.5rem)] hidden flex-col items-center gap-2.5 lg:flex"
      >
        {t("home.hero.scroll")}
        <i className="tm-cue block h-12 w-px bg-ink" />
      </p>
    </section>
  );
}
