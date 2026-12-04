/**
 * A phone held sideways: wide but very short, and below the `lg` desktop layout.
 * One source for both the Tailwind `land:` variant (tailwind.config.ts) and
 * `useLandscapePhone`, so the CSS and the JS never disagree about the layout.
 */
export const LANDSCAPE_PHONE_QUERY =
  "(orientation: landscape) and (max-height: 540px) and (max-width: 1023px)";

/**
 * Every phone, upright or sideways: the layouts that use tabs instead of one long page (Tailwind `phone:`).
 * Tablets held upright (768px and wider) keep the stacked page.
 */
export const PHONE_QUERY = `(max-width: 767px), ${LANDSCAPE_PHONE_QUERY}`;
