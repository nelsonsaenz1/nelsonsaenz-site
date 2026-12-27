/**
 * The site's mark: the initials drawn on a five-by-five pixel grid, gold on the
 * start level's indigo, over a strip of its sunset. Square corners, like everything
 * else. Shared by both icons. The colors are --bg, --accent and --brand in app/globals.css.
 */
const N = ["X...X", "XX..X", "X.X.X", "X..XX", "X...X"];
const S = [".XXXX", "X....", ".XXX.", "....X", "XXXX."];

export default function Mark({ size }: { size: number }) {
  /* Eleven columns of letters (5, a gap, 5) with two columns of margin either side. */
  const px = Math.floor(size / 15);
  const left = Math.round((size - px * 11) / 2);
  const top = Math.round((size - px * 5) / 2) - px;
  const cells = [N, S].flatMap((glyph, g) =>
    glyph.flatMap((row, y) => [...row].flatMap((c, x) => (c === "X" ? [{ x: left + (x + g * 6) * px, y: top + y * px }] : []))),
  );
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0e0d2a" }}>
      {cells.map((c, i) => (
        <div key={i} style={{ position: "absolute", left: c.x, top: c.y, width: px, height: px, background: "#ffc857" }} />
      ))}
      <div style={{ position: "absolute", left: left, top: top + px * 6, width: px * 11, height: px, background: "#ff7a59" }} />
    </div>
  );
}
