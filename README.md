# whitmore.io

My personal site, built with [Hatch](https://github.com/alexwhitmore/hatchmd). The pages are plain Markdown and `.hatch/site.json` holds the settings. The live demo in the Open WebUI post is built from `.demos/`.

Build and deploy:

```sh
npm ci
npm run build    # writes site/
npm run deploy   # Cloudflare Pages, project whitmore-io
```

Link preview pictures need Playwright (`npx playwright install chromium`); without it the build skips them. To build with a local Hatch checkout instead of the npm release, set `HATCH_SITE="npx tsx ../hatchmd/packages/publish/src/site-cli.ts"`.

`site/` and `Demos/` are build output and stay out of git. The old Astro version is in the history before the switch to Hatch.
