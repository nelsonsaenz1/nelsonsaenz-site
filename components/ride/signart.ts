import { UNIT, type Sign } from "./signs";

/**
 * A sign's face, painted on a canvas so the scene can also draw it on its board.
 *
 * The sharp version of a sign is a page element, laid over the picture. A page
 * element cannot be half covered by a wall or thinned by the mist, so it is only
 * shown when its board is near and wholly in view. This painted copy is drawn in
 * the world like anything else, so a far board, a board with something in front
 * of it, and every board a visitor flies past in Explore still shows its logo.
 *
 * Nothing here decides how a sign looks. It reads the page element: where each
 * part sits, its type, its colors. A logo is the owner's file, drawn as it is.
 */

type Box = { x: number; y: number; w: number; h: number };

/** Where a part sits inside its sign, in the sign's own pixels. Layout numbers, so the matrix that lays the sign on its board does not come into it. */
function place(el: HTMLElement, root: HTMLElement): Box {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

const files = new Map<string, Promise<HTMLImageElement>>();
/** A picture file, ready to draw. An SVG is given a size of its own first: without one some browsers draw nothing on a canvas. */
function picture(src: string): Promise<HTMLImageElement> {
  let p = files.get(src);
  if (!p) {
    p = (async () => {
      let url = src;
      if (/\.svg($|\?)/.test(src)) {
        const doc = new DOMParser().parseFromString(await (await fetch(src)).text(), "image/svg+xml");
        const svg = doc.documentElement;
        const view = svg.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
        const w = view?.[2] || parseFloat(svg.getAttribute("width") ?? "") || 24;
        const h = view?.[3] || parseFloat(svg.getAttribute("height") ?? "") || 24;
        const k = 1024 / Math.max(w, h);
        svg.setAttribute("width", String(Math.round(w * k)));
        svg.setAttribute("height", String(Math.round(h * k)));
        url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
      }
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    })();
    files.set(src, p);
  }
  return p;
}

const url = (css: string) => /url\(["']?([^"')]+)["']?\)/.exec(css)?.[1];

/** The largest box of a picture's shape that fits in `b`, or, with `cover`, the smallest that fills it. */
function fit(img: HTMLImageElement, b: Box, cover = false): Box {
  const a = img.naturalWidth / img.naturalHeight || 1;
  const wide = a > b.w / b.h !== cover;
  const w = wide ? b.w : b.h * a;
  const h = wide ? b.w / a : b.h;
  return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
}

/** One line of type, letter by letter when the letters are spaced, starting at `x`. Returns how wide it came out. */
function line(g: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number, draw = true) {
  if (!gap) {
    if (draw) g.fillText(text, x, y);
    return g.measureText(text).width;
  }
  let at = x;
  for (const ch of text) {
    if (draw) g.fillText(ch, at, y);
    at += g.measureText(ch).width + gap;
  }
  return at - x;
}

/** The lettering of one element, as the page sets it. */
function words(g: CanvasRenderingContext2D, el: HTMLElement, root: HTMLElement, k: number, text = el.textContent ?? "") {
  const cs = getComputedStyle(el);
  const b = place(el, root);
  const size = parseFloat(cs.fontSize);
  const lh = parseFloat(cs.lineHeight) || size * 1.2;
  const gap = parseFloat(cs.letterSpacing) || 0;
  const padX = parseFloat(cs.paddingLeft) || 0;
  const padY = parseFloat(cs.paddingTop) || 0;
  if (cs.textTransform === "uppercase") text = text.toUpperCase();
  if (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") {
    g.fillStyle = cs.backgroundColor;
    g.fillRect(b.x, b.y, b.w, b.h);
  }
  g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  /* The page broke the lines at the sign's edge, and the element is as wide as its widest line. Filling each line up to that width breaks them in the same places. */
  const rows: string[] = [];
  if (cs.whiteSpace === "nowrap") rows.push(text);
  else {
    let row = "";
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const next = row ? `${row} ${word}` : word;
      if (row && line(g, next, 0, 0, gap, false) > b.w - 2 * padX + 0.5) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    if (row) rows.push(row);
  }
  const m = g.measureText("Hg");
  const up = m.fontBoundingBoxAscent ?? size * 0.8;
  const down = m.fontBoundingBoxDescent ?? size * 0.2;
  const middle = cs.textAlign === "center";
  const lit = cs.textShadow && cs.textShadow !== "none";
  const put = () =>
    rows.forEach((row, i) => {
      const x = middle ? b.x + (b.w - line(g, row, 0, 0, gap, false)) / 2 : b.x + padX;
      line(g, row, x, b.y + padY + i * lh + (lh - up - down) / 2 + up, gap);
    });
  g.fillStyle = cs.color;
  if (lit) {
    /* Lettering lit from inside: a wide glow, then a tight one. A canvas measures a glow in its own pixels. */
    for (const [blur, color] of [[44, "#4d6dffcc"], [18, "#7f97ff"]] as const) {
      g.shadowBlur = blur * k;
      g.shadowColor = color;
      put();
    }
    g.shadowBlur = 0;
    g.shadowColor = "transparent";
  }
  put();
}

/**
 * Paints a sign's face on a canvas, from its page element. `lit` is how many of
 * the pier's lamps are on, for the one sign with a dial. The canvas is made on
 * the first call and painted over on the next.
 */
export async function paint(sign: Sign, el: HTMLElement, lit = 0, canvas = document.createElement("canvas")) {
  const W = sign.w * UNIT;
  const H = sign.h * UNIT;
  /* A small plate is seen close up when the marble passes it, so it is painted larger than it is laid out. */
  const k = Math.min(4.6, Math.max(1, (W < 200 ? 512 : 1280) / Math.max(W, H)));
  const arts = [...el.querySelectorAll<HTMLElement>(".sign-art")];
  const sources = arts.map((a) => url(a.style.getPropertyValue("--mark")) ?? url(a.style.backgroundImage));
  const type = [...el.querySelectorAll<HTMLElement>(".sign-word, .sign-dial b")];
  const [pictures] = await Promise.all([
    Promise.all(sources.map((src) => (src ? picture(src).catch(() => null) : null))),
    Promise.all(type.map((t) => document.fonts.load(`${getComputedStyle(t).fontWeight} ${getComputedStyle(t).fontSize} ${getComputedStyle(t).fontFamily}`).catch(() => null))),
  ]);

  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  const g = canvas.getContext("2d")!;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, W, H);

  /* Office Hours is a dark board lit from inside, as its rule in globals.css sets it: a pool of light, a glow round the inside edge, then a dark line and a bright one. */
  if (sign.id === "officehours") {
    g.save();
    g.translate(W / 2, H / 2);
    g.scale(1, H / W);
    const pool = g.createRadialGradient(0, 0, 0, 0, 0, (W / 2) * Math.SQRT2);
    pool.addColorStop(0, "#1c2470");
    pool.addColorStop(0.78, "#0b0a1c");
    pool.addColorStop(1, "#0b0a1c");
    g.fillStyle = pool;
    g.fillRect(-W / 2, -W / 2, W, W);
    g.restore();
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    g.shadowBlur = 46 * k;
    g.shadowColor = "#4d6dff88";
    g.lineWidth = 12;
    g.strokeStyle = "#4d6dff";
    g.strokeRect(-6, -6, W + 12, H + 12);
    g.restore();
    for (const [inset, color] of [[9, "#0b0a1c"], [5, "#4d6dff"]] as const) {
      g.fillStyle = color;
      g.fillRect(0, 0, W, inset);
      g.fillRect(0, H - inset, W, inset);
      g.fillRect(0, 0, inset, H);
      g.fillRect(W - inset, 0, inset, H);
    }
  }

  arts.forEach((a, i) => {
    const img = pictures[i];
    if (!img) return;
    const b = place(a, el);
    if (!b.w || !b.h) return;
    if (a.dataset.mark === undefined) {
      const to = fit(img, b, getComputedStyle(a).backgroundSize === "cover");
      g.save();
      g.beginPath();
      g.rect(b.x, b.y, b.w, b.h);
      g.clip();
      g.drawImage(img, to.x, to.y, to.w, to.h);
      g.restore();
      return;
    }
    /* A mark in one ink: the file gives the shape, the sign gives the color, as the page's mask does. */
    const cut = document.createElement("canvas");
    cut.width = Math.max(1, Math.round(b.w * k));
    cut.height = Math.max(1, Math.round(b.h * k));
    const c = cut.getContext("2d")!;
    const to = fit(img, { x: 0, y: 0, w: cut.width, h: cut.height });
    c.drawImage(img, to.x, to.y, to.w, to.h);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = a.style.getPropertyValue("--ink") || "#000";
    c.fillRect(0, 0, cut.width, cut.height);
    g.drawImage(cut, b.x, b.y, b.w, b.h);
  });

  for (const t of el.querySelectorAll<HTMLElement>(".sign-word")) words(g, t, el, k);

  /* The dial: 28 marks in a ring, solid for each lamp that is on, and the count in the middle. */
  const dial = el.querySelector<HTMLElement>(".sign-dial");
  if (dial) {
    const b = place(dial, el);
    const u = b.w / 100;
    g.save();
    g.translate(b.x + b.w / 2, b.y + b.h / 2);
    g.fillStyle = "#0a2633";
    for (let i = 0; i < 28; i++) {
      g.save();
      g.rotate((i * 2 * Math.PI) / 28);
      g.globalAlpha = Math.min(1, Math.max(0.16, lit - i));
      g.fillRect(-2.6 * u, -47 * u, 5.2 * u, 12 * u);
      g.restore();
    }
    g.restore();
    const n = dial.querySelector<HTMLElement>("b");
    if (n) {
      const cs = getComputedStyle(n);
      const size = parseFloat(cs.fontSize);
      g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      g.fillStyle = cs.color;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const m = g.measureText("0");
      const up = m.fontBoundingBoxAscent ?? size * 0.8;
      const down = m.fontBoundingBoxDescent ?? size * 0.2;
      g.fillText(String(lit), b.x + b.w / 2, b.y + b.h / 2 + (up - down) / 2);
    }
  }
  return canvas;
}
