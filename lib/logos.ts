/**
 * Where each logo lives. A logo is shown as its owner draws it, in its owner's
 * colors: never tinted, never redrawn. The ride's signs and the text page both
 * read this list. Glacwell's is the one made here; it has no other logo.
 */

/** A full-color logo file in public/logos/color. */
export const color = (file: string) => `/logos/color/${file}`;

/**
 * The logo for each outside service, in the order of `integrations`. Two of
 * Apple's three would be the same mark, so each says which it is underneath.
 * The affiliate feeds are three companies on one plate.
 */
export const serviceLogos: [files: string[], note?: string][] = [
  [["appstore.svg"]],
  [["apple.svg"], "Sign in"],
  [["apple.svg"], "Vision Speech MapKit"],
  [["supabase.svg"]],
  [["openrouter.svg"]],
  [["superwall.svg"]],
  [["expo.svg"]],
  [["posthog.svg"]],
  [["openmeteo.png"]],
  [["awin.svg", "rakuten.svg", "datafeedr.svg"]],
  [["pinterest.svg"]],
  [["resend.svg"]],
  [["slack.svg"]],
  [["githubactions.svg"]],
  [["vercel.svg"]],
];

/** The mark of each place I have worked or built for, by the name `experience` uses. */
export const companyLogos: Record<string, string> = {
  "King & Company": "/logos/kingcompany-mark.png",
  Cinch: "/cinch/icon.png",
  "Office Hours": "/logos/officehours.svg",
  MetaOrtho: "/logos/metaortho-navy.svg",
  Glacwell: "/logos/glacwell-mark.svg",
  "Better Brain": "/logos/betterbrain-icon.png",
  "Broadway Bank": "/logos/broadwaybank.svg",
  "Hey! Food is Ready": "/logos/heyfood.png",
};
