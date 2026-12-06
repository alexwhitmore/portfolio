# whitmore.io

My personal site, built with [Hatch](https://github.com/alexwhitmore/hatchmd). The pages are plain Markdown, `.hatch/site.json` holds the settings, and `site/` is the built output.

Rebuild:

```sh
npx tsx <hatch>/packages/publish/src/site-cli.ts build . --out site --cloudflare-analytics
```

Deploy:

```sh
npx wrangler@4 pages deploy site --project-name whitmore-io --branch main
```

The old Astro version is on `main`.
