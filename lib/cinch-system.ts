/** The Cinch architecture and five real request paths through it, as the code runs them. */

export type Zone = "phone" | "backend" | "outside";
export type NodeId =
  | "app" | "engine" | "native" | "cache"
  | "auth" | "pg" | "rpc" | "fn" | "cron" | "storage"
  | "openrouter" | "apple" | "superwall" | "expo" | "weather" | "posthog" | "resend" | "feeds";

export const zones: { id: Zone; title: string; note: string }[] = [
  { id: "phone", title: "On the phone", note: "React Native, Expo, Swift" },
  { id: "backend", title: "Supabase", note: "Postgres and Deno" },
  { id: "outside", title: "Outside services", note: "Verified, metered or scheduled" },
];

export const nodes: { id: NodeId; zone: Zone; name: string; sub: string }[] = [
  { id: "app", zone: "phone", name: "App", sub: "42 feature modules" },
  { id: "engine", zone: "phone", name: "Styling engine", sub: "Beam search, OKLCH color math" },
  { id: "native", zone: "phone", name: "Swift modules", sub: "Vision, Speech, MapKit" },
  { id: "cache", zone: "phone", name: "Offline store", sub: "SQLite cache, upload queue" },
  { id: "auth", zone: "backend", name: "Auth", sub: "Sign in with Apple" },
  { id: "pg", zone: "backend", name: "Postgres", sub: "63 tables, all under RLS" },
  { id: "rpc", zone: "backend", name: "Commands", sub: "Transactional, idempotent" },
  { id: "fn", zone: "backend", name: "Edge functions", sub: "21, schema-checked" },
  { id: "cron", zone: "backend", name: "pg_cron", sub: "15 scheduled jobs" },
  { id: "storage", zone: "backend", name: "Storage", sub: "Private buckets" },
  { id: "openrouter", zone: "outside", name: "OpenRouter", sub: "Vision and language models" },
  { id: "apple", zone: "outside", name: "App Store", sub: "Signed purchase events" },
  { id: "superwall", zone: "outside", name: "Superwall", sub: "Paywall and trials" },
  { id: "expo", zone: "outside", name: "Expo Push", sub: "Delivery and receipts" },
  { id: "weather", zone: "outside", name: "Open-Meteo", sub: "Forecast, geocoding" },
  { id: "posthog", zone: "outside", name: "PostHog", sub: "Product analytics" },
  { id: "resend", zone: "outside", name: "Resend", sub: "Email" },
  { id: "feeds", zone: "outside", name: "Affiliate feeds", sub: "Awin, Rakuten, Datafeedr" },
];

export type Step = { at: NodeId; title: string; body: string };
export type Flow = { id: string; name: string; summary: string; steps: Step[] };

export const flows: Flow[] = [
  {
    id: "garment",
    name: "Add a garment",
    summary: "A photo becomes a tagged row without ever being lost.",
    steps: [
      { at: "native", title: "Cut it out on the phone", body: "A Swift module I wrote uses Apple’s Vision framework to lift the garment off its background. No server is involved." },
      { at: "cache", title: "Queue the upload", body: "A persisted queue uploads three at a time and survives a closed app or a dead connection." },
      { at: "storage", title: "Store the photo", body: "It lands in a private bucket whose access policies are covered by the database tests." },
      { at: "fn", title: "Call tag-item", body: "One edge function call per garment, after the person’s usage limit is checked." },
      { at: "openrouter", title: "Ask a vision model", body: "The model and its settings come from a config table, so I can change models without shipping a release." },
      { at: "fn", title: "Validate the answer", body: "The reply has to pass a schema. On any failure the garment is kept and marked for review." },
      { at: "pg", title: "Write the row", body: "Row-level security decides who can ever read it. There is no other authorization layer." },
    ],
  },
  {
    id: "outfit",
    name: "Build today’s outfit",
    summary: "The search runs on the phone. The model only ranks what the engine found.",
    steps: [
      { at: "cache", title: "Read the closet", body: "The closet is already on the phone in SQLite, so this works with no signal." },
      { at: "weather", title: "Read the day", body: "The forecast comes from Open-Meteo and today’s plans from the phone’s calendar." },
      { at: "engine", title: "Search", body: "A staged beam search scores real garments with color math in OKLCH and a linear model of the person’s taste. It takes about ten milliseconds." },
      { at: "fn", title: "Send the shortlist", body: "Only the best dozen go to generate-outfits. The model never sees the whole closet." },
      { at: "openrouter", title: "Re-rank and explain", body: "A language model picks from that list by ID and writes the reason. It can’t add a garment." },
      { at: "app", title: "Show it, or degrade", body: "If the function is down or the phone is offline, the engine’s own pick is shown with a plain “styling offline” note." },
    ],
  },
  {
    id: "write",
    name: "Save an outfit",
    summary: "Three writes that happen together once, however many times the phone retries.",
    steps: [
      { at: "app", title: "Mint an operation ID", body: "The phone creates one ID per tap and holds it until the write succeeds." },
      { at: "rpc", title: "Run one transaction", body: "wear_outfit_tx creates the outfit, attaches its garments and counts the wear, or does none of it." },
      { at: "pg", title: "Record the command", body: "The operation ID is written to command_log inside the same transaction." },
      { at: "cache", title: "Retry safely", body: "If the signal dropped, the retry carries the same ID and gets the original outfit back. Nothing is doubled." },
    ],
  },
  {
    id: "payment",
    name: "Take a payment",
    summary: "The plan changes only on Apple’s verified word.",
    steps: [
      { at: "superwall", title: "Show the paywall", body: "Superwall presents the paywall and the purchase goes through Apple." },
      { at: "apple", title: "Apple reports it", body: "App Store Server Notifications post a signed payload straight to my endpoint." },
      { at: "fn", title: "Verify the signature", body: "asc-notifications checks the certificate chain against a pinned Apple root before it trusts a byte." },
      { at: "superwall", title: "Forward it", body: "The untouched body goes on to Superwall, so its own pipeline keeps working." },
      { at: "pg", title: "Set the plan", body: "The plan column has no client write policy. Only this server path can change it." },
      { at: "fn", title: "Reconcile strays", body: "A purchase made before sign-in is matched to its owner the next time a session starts." },
    ],
  },
  {
    id: "push",
    name: "Send a push",
    summary: "Scheduled in SQL, booked before sending, cleaned up after.",
    steps: [
      { at: "cron", title: "Tick", body: "pg_cron wakes each notification channel on its schedule." },
      { at: "pg", title: "Claim", body: "A SQL function decides who is owed a message and books it in the same statement, so nobody gets it twice." },
      { at: "fn", title: "Compose", body: "send-push looks up the devices and builds one payload per claim." },
      { at: "expo", title: "Deliver", body: "Expo’s push service hands the batch to Apple." },
      { at: "fn", title: "Clean up", body: "A second job reads the receipts, deletes dead tokens and releases claims that were never attempted." },
    ],
  },
];
