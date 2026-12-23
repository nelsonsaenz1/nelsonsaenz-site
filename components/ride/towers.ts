import { district, Towers, type District } from "./city/kit";
import { downtown } from "./city/downtown";
import { shores } from "./city/shores";
import { ruins } from "./city/ruins";
import { landmarks } from "./city/landmarks";
import { port } from "./city/port";
import { fold } from "./city/fold";
import { bridges } from "./city/bridges";

/**
 * The city the rail runs through. It is one mesh: a downtown on an island past
 * the end of the rail, a bank of towers along each shore, and at the waterline a
 * rank of old slabs that lean and sink, the way a city someone dreamed up and then
 * left would. Each district is one file under `city/`, and this file only puts
 * them together. Its windows are drawn by the shader in `City.tsx`.
 * It has no colors of its own. It takes the level's, so it belongs to every stop.
 */

/* Each district has its own stream of numbers, so a change to one leaves the others as they were. */
const DISTRICTS: [string, number, (c: District) => void][] = [
  ["downtown", 41, downtown],
  ["shores", 43, shores],
  ["ruins", 47, ruins],
  ["landmarks", 53, landmarks],
  ["port", 59, port],
  ["fold", 61, fold],
  ["bridges", 67, bridges],
];

function build() {
  const b = new Towers();
  const tally: { name: string; boxes: number; error?: string }[] = [];
  for (const [name, seed, make] of DISTRICTS) {
    const before = b.count;
    let error: string | undefined;
    /* One district that fails to build leaves a gap, not a blank page. */
    try {
      make(district(b, seed));
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
      console.error(`The district "${name}" could not be built: ${error}`);
    }
    tally.push({ name: `city:${name}`, boxes: b.count - before, error });
  }
  return { geometry: b.geometry(), boxes: b.count, tally };
}

let made: ReturnType<typeof build> | null = null;
/** The city, built once. */
export const city = () => (made ??= build());
