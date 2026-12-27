"use client";

import { useEffect } from "react";

/**
 * Draws a server-rendered sketch in when it scrolls into view. Without script,
 * or with reduced motion, the sketch is simply there.
 */
export default function SketchReveal({ target }: { target: string }) {
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.6) return;
    el.dataset.draw = "wait";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.draw = "go";
        io.disconnect();
      },
      { rootMargin: "0px 0px -28% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);
  return null;
}
