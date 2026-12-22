# nelsonsaenz-site

Personal site for Nelson Saenz. Next.js 15 (App Router) and Tailwind 4, deployed on Vercel.

```
npm ci
npm run dev
```

- **Copy** lives in `lib/content.ts`. The job change is two dates at the top of that file; the wording follows them.
- **The system map** is `components/SystemMap.tsx`, with its nodes and request paths in `lib/cinch-system.ts`. Keep every step true to the Cinch code.
- **Design rules** are in `DESIGN.md`.
- **Resume** source is `resume/resume.html`. Run `node resume/build.mjs` to print the PDF.
