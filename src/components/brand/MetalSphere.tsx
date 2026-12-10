import { sphereBackground } from "@/lib/results/sphere";

/** With a skin disc: the box is this many sphere-widths wide and tall, and the sphere sits this
 * far above the bottom (so it rests on the disc rather than inside it). */
const DISC_WIDTH = 1.35;
const DISC_HEIGHT = 1.12;
const DISC_LIFT = 0.12;

/**
 * A glossy metal sphere in its data colour (M7.5, prototype C's tray look). Decorative: the metal's
 * name is always given in text beside it. With `skin`, the sphere rests on a small disc of the
 * user's sampled skin colour, so the metal is always seen against the skin (SPEC §3).
 */
export function MetalSphere({
  swatch,
  size,
  skin,
  className = "",
}: {
  swatch: readonly string[];
  /** Diameter in px. */
  size: number;
  /** The sampled skin colour (#rrggbb) to rest on, or none. */
  skin?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-sphere
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={
        skin
          ? { width: size * DISC_WIDTH, height: size * DISC_HEIGHT }
          : { width: size, height: size }
      }
    >
      {skin && (
        <span
          data-skin-disc
          className="absolute bottom-0 left-1/2 h-[30%] w-full -translate-x-1/2 rounded-[50%] shadow-[inset_0_-3px_6px_rgb(0_0_0/0.18),inset_0_2px_4px_rgb(255_255_255/0.25)]"
          style={{ backgroundColor: skin }}
        />
      )}
      <span
        className="relative block rounded-full shadow-[inset_0_-8px_14px_rgb(0_0_0/0.25),inset_0_5px_12px_rgb(255_255_255/0.35),0_18px_24px_-12px_rgb(0_0_0/0.55)]"
        style={{
          width: size,
          height: size,
          background: sphereBackground(swatch),
          marginBottom: skin ? size * DISC_LIFT : 0,
        }}
      />
    </span>
  );
}
