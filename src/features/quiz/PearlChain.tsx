import { PEARL_HIGHLIGHT } from "@/components/brand/metals";

/** Vertical position of each pearl on the hanging chain, in px from the top (prototype C). */
const PEARL_DROP_PX = [26, 36, 36, 26];

/**
 * Progress as pearls on a chain (M7.5, prototype C): one pearl per question, filled once it has
 * an answer ("Not sure" counts: the question was seen and skipped on purpose); the current one has
 * an accent ring. Decorative: "Question 2 of 4" says the same in words. The fill and the small
 * scale-up only transition when motion is allowed.
 */
export function PearlChain({
  answered,
  current,
}: {
  answered: readonly boolean[];
  current: number;
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="pearl-chain"
      className="relative mt-2 mb-6 flex h-14 justify-around"
    >
      {/* The chain: a gold hairline hanging in a shallow curve. */}
      <span className="absolute inset-x-0 top-1 h-10 rounded-[0_0_50%_50%/0_0_100%_100%] border-b border-gold-a" />
      {answered.map((done, i) => (
        <span
          key={i}
          data-done={done || undefined}
          data-current={i === current || undefined}
          style={{
            top: PEARL_DROP_PX[i] ?? PEARL_DROP_PX[0],
            background: done
              ? `radial-gradient(circle at 35% 35%, ${PEARL_HIGHLIGHT}, var(--tm-gold-b) 60%, var(--tm-gold-a))`
              : undefined,
          }}
          className={`relative size-[18px] rounded-full border motion-safe:transition-[background,transform,border-color] motion-safe:duration-500 motion-safe:ease-spring ${
            done ? "scale-[1.3] border-gold-a" : "bg-surface"
          } ${i === current ? "border-accent ring-2 ring-accent/40 ring-offset-2 ring-offset-bg" : done ? "" : "border-line"}`}
        />
      ))}
    </div>
  );
}
