import type { Metadata } from "next";
import { A } from "@/components/Link";
import { SiteHeader } from "@/components/Site";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap lost">
        <p className="lost-num" aria-hidden>
          404
        </p>
        <h1 className="t-title mt-6">Page not found</h1>
        <p className="mute mt-2">Nothing lives at this address.</p>
        <p className="mt-8 flex flex-wrap gap-3">
          <A href="/" className="btn btn-solid">
            Start the ride
          </A>
          <A href="/text" className="btn">
            Read the text version
          </A>
        </p>
      </main>
    </>
  );
}
