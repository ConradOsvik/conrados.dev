# conrados.dev

**[conrados.dev](https://conrados.dev)**

My personal website, with my projects and a blog. It's built with [Astro](https://astro.build), React and Tailwind CSS.

The dithered pictures are drawn live in the browser and change when you point at a project. Every key shown in brackets is a keyboard shortcut.

## Development

You need Node 22.23.4 or newer and pnpm.

```bash
pnpm install
pnpm dev          # start the dev server
pnpm build        # build the site
pnpm check        # check types, common mistakes and formatting
pnpm format       # format the code
```

## Where things are

- `src/lib/site.ts`: the projects and links on the front page
- `src/content/blog`: blog posts, written in MDX. Drafts (`draft: true`) only show up with `pnpm dev`.
- `src/components/dither`: the dithered pictures
- `src/components/digit-net`: the neural network that reads handwritten digits, used in a blog post
- `src/styles/globals.css`: colors, fonts and text styles
- `src/lib/og.tsx`: the images that show up when a link is shared, drawn when the site builds

## Deployment

The site is static files on Cloudflare. Every push to `main` goes live, and pull requests get a preview link.
