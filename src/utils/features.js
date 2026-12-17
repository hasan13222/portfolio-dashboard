// pp_server stores a project's features as one string, separated by "_b"
// (e.g. "Cart_b Stripe payments_b Admin dashboard"). The portfolio site splits it the same way.
export const FEATURE_SEPARATOR = "_b";

/** The stored string -> a list of trimmed, non-empty features. */
export const toFeatureList = (features) =>
  typeof features === "string"
    ? features
        .split(FEATURE_SEPARATOR)
        .map((f) => f.trim())
        .filter(Boolean)
    : [];

/** A list from the form -> the string pp_server stores. Blank entries are dropped. */
export const toFeatureString = (list) =>
  (Array.isArray(list) ? list : [])
    .map((f) => (typeof f === "string" ? f.trim() : ""))
    .filter(Boolean)
    .join(`${FEATURE_SEPARATOR} `);
