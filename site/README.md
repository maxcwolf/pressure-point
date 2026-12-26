# pressure-point.waxwolf.co

The game's page: `index.html`, `src/` and the files in `public`. It runs as a Cloudflare Worker that only serves files, and the game itself stays at [maxcwolf.github.io/pressure-point](https://maxcwolf.github.io/pressure-point/). It is a project of its own, with pnpm, apart from the game's build.

- `pnpm install`, then `pnpm dev`, shows it here.
- `pnpm run deploy` puts it live. Pushing `main` does not.

The download links always fetch the newest release, so a release needs no change here. These are copies, to be made again when they change in the game:

- `public/pictures` and `public/guests`: pictures of version 0.37.0, drawn Full, in centers that were played or laid out and run.
- `public/pa`: some of the PA's recordings, from `src/sounds/announcer`. Their words are in `src/announcer.ts`.
- `public/logo.webp`, `public/icon.svg` and `public/fonts`: the wordmark, the favicon and Fredoka.
- The ailments' names, and how many there are, from `src/core/data/conditions.ts`.
