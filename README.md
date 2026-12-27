# nelsonsaenz-site

Personal site for Nelson Saenz. Next.js 15 (App Router) and Tailwind 4, deployed on Vercel.

```
npm ci
npm run dev
```

- **Copy** lives in `lib/content.ts`. The job change is two dates at the top of that file; the wording follows them.
- **The system map** is `components/SystemMap.tsx`, with its nodes and request paths in `lib/cinch-system.ts`. Keep every step true to the Cinch code.
- **The ride** is `components/ride`, with the rail and each level's colors in `lib/ride.ts`. It is drawn small and scaled up with hard pixels.
- **The trailer** is [`public/trailer.mp4`](public/trailer.mp4), the ride as one 28 second shot. `node scripts/trailer.mjs` films it again from a running production build.
- **Design rules** are in `DESIGN.md`.
- **Production build beside the dev server:** `NEXT_DIST_DIR=.next-prod npx next build`, then `NEXT_DIST_DIR=.next-prod npx next start -p 3001`.
- **Resume** source is `resume/resume.html`. Run `node resume/build.mjs` to print the PDF.
