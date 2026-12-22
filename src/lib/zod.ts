/**
 * Zod, set up for the Content Security Policy (D-057): without `jitless` it probes for eval with
 * `new Function`, which the policy blocks and the browser reports as a violation even though Zod
 * catches it. Import `z` from here in anything that reaches the browser.
 */
import { z } from "zod";

z.config({ jitless: true });

export { z };
