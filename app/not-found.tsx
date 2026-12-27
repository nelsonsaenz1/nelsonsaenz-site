import { A } from "@/components/Link";
import { SiteHeader } from "@/components/Site";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap grid min-h-[70svh] content-center py-20">
        <p className="num mute">404</p>
        <h1 className="t-hero mt-3 max-w-[16ch]">No route matches this address.</h1>
        <p className="t-lead mute mt-5">The page you asked for doesn’t exist, or it moved.</p>
        <p className="mt-8">
          <A href="/" className="btn btn-solid">
            Go to the home page
          </A>
        </p>
      </main>
    </>
  );
}
