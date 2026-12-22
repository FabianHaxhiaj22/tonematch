import { PEARL_HIGHLIGHT } from "@/components/brand/metals";

/** Vertical position of each pearl on the hanging chain, in px from the top (prototype C). */
const PEARL_DROP_PX = [20, 30, 30, 20];

/**
 * Progress as pearls on a chain (M7.5, prototype C): one pearl per question, filled once it has
 * an answer ("Not sure" counts: the question was seen and skipped on purpose); the current one has
 * an ink ring. Each pearl is a button to its question (44 px target). The fill and the small
 * scale-up only transition when motion is allowed.
 */
export function PearlChain({
  answered,
  current,
  label,
  onSelect,
}: {
  answered: readonly boolean[];
  current: number;
  /** The accessible name of the pearl for a question (0-based). */
  label: (index: number) => string;
  onSelect: (index: number) => void;
}) {
  return (
    <div data-testid="pearl-chain" className="relative mb-2 flex h-[4.5rem] justify-around">
      {/* The chain: a hairline hanging in a shallow curve. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1 h-[2.2rem] rounded-[0_0_50%_50%/0_0_100%_100%] border-b border-gold-a"
      />
      {answered.map((done, i) => (
        <span
          key={i}
          data-done={done || undefined}
          data-current={i === current || undefined}
          style={{ top: PEARL_DROP_PX[i] ?? PEARL_DROP_PX[0] }}
          className="relative size-11"
        >
          <button
            type="button"
            onClick={() => onSelect(i)}
            aria-label={label(i)}
            aria-current={i === current ? "true" : undefined}
            className="group grid size-11 cursor-pointer place-items-center rounded-full"
          >
            <span
              aria-hidden="true"
              style={{
                background: done
                  ? `radial-gradient(circle at 35% 35%, ${PEARL_HIGHLIGHT}, var(--tm-gold-b) 60%, var(--tm-gold-a))`
                  : undefined,
              }}
              className={`block size-[18px] rounded-full border motion-safe:transition-[background,transform,border-color] motion-safe:duration-500 motion-safe:ease-spring [@media(hover:hover)]:group-hover:scale-150 ${
                done ? "scale-[1.3] border-gold-a" : "bg-surface"
              } ${i === current ? "border-accent ring-2 ring-accent/40 ring-offset-2 ring-offset-bg" : done ? "" : "border-muted"}`}
            />
          </button>
        </span>
      ))}
    </div>
  );
}
