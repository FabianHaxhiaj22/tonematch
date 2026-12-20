import Link from "next/link";
import type { ComponentProps } from "react";
import { BUTTON_OUTLINE, BUTTON_PRIMARY } from "./buttons";

type Variant = "primary" | "outline";
const CLASSES: Record<Variant, string> = { primary: BUTTON_PRIMARY, outline: BUTTON_OUTLINE };

type Props =
  | ({ variant?: Variant } & ComponentProps<typeof Link>)
  | ({ variant?: Variant; href?: undefined } & ComponentProps<"button">);

/** The site's button: a link when it has an `href`, a button otherwise. */
export function Button({ variant = "primary", className = "", ...props }: Props) {
  const classes = `${CLASSES[variant]} ${className}`;
  if (props.href !== undefined) return <Link {...props} className={classes} />;
  return <button type="button" {...props} className={classes} />;
}
