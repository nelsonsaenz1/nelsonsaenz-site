# nelsonsaenz-site

Personal site for Nelson Saenz. Next.js 15 (App Router) and Tailwind 4, deployed on Vercel.

```
npm ci
npm run dev
```

- **Copy** lives in `lib/content.ts`. The job change is two dates at the top of that file; the wording follows them.
- **Colors** come from `lib/engine`, a small port of the color scoring in [Cinch](https://github.com/nelsonsaenz1/cinch). `closet.ts` holds the ten pieces and turns an outfit into the page's palette.
- **Design rules** are in `DESIGN.md`.
- **Resume** source is `resume/resume.html`. Run `node resume/build.mjs` to print the PDF.
