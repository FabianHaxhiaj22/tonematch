import Link from "next/link";
import type { ComponentProps } from "react";

/** A caps link with an underline that redraws on hover. At least 44 px tall. */
export function TextLink({ className = "", children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={`inline-flex min-h-11 items-center ${className}`}>
      <span className="tm-underline eyebrow">{children}</span>
    </Link>
  );
}
