/** Response header settings (SPEC §12). */

/**
 * False until the privacy page is live (SPEC §12, M8): every response asks search engines not to
 * index or follow. Set to true in the PR that adds /privacy.
 */
export const ALLOW_INDEXING: boolean = false;

/** How long browsers insist on https once they have seen the site: two years. */
export const HSTS_MAX_AGE_S = 63_072_000;
