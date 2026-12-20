import { useT } from "@/i18n/useT";

/**
 * The photo step's left half (redesign milestone 5): a quiet stage with an oval to fit your face
 * in and four corner marks, as in the design. Decorative: the tips and the picker are beside it.
 */
export function OvalGuide() {
  const t = useT();
  const line = { fill: "none", stroke: "#151413", strokeWidth: 1.5 } as const;
  return (
    <div
      data-testid="oval-guide"
      className="relative hidden aspect-[3/4] max-h-[calc(100svh-12rem)] place-items-center bg-sunken lg:sticky lg:top-24 lg:grid"
    >
      <svg viewBox="0 0 300 400" aria-hidden="true" className="h-[86%] w-auto overflow-visible">
        <ellipse cx={150} cy={190} rx={105} ry={140} strokeDasharray="4 6" {...line} />
        <path d="M20 50V20h30M250 20h30v30M280 350v30h-30M50 380H20v-30" {...line} />
      </svg>
      <p className="eyebrow absolute bottom-6 left-6 text-muted">{t("analyze.stage.caption")}</p>
    </div>
  );
}
