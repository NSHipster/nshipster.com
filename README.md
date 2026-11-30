# NSHipster.com

[NSHipster](https://nshipster.com) is a journal of the overlooked bits in
Swift, Objective-C and Cocoa.

This repository hosts the source code that generates and deploys
[NSHipster.com](https://nshipster.com).
For the articles themselves,
see [this repository](https://github.com/nshipster/articles).

---

## Requirements

- Git
- [mise](https://mise.jdx.dev), which installs the pinned version of Node.js
  (`brew install mise`)

## Running Locally

Clone the repository, then set it up:

```terminal
$ git clone git@github.com:NSHipster/nshipster.com.git
$ cd nshipster.com
$ mise run setup
```

Setup installs Node.js,
checks out the English articles at the revision recorded in this repository,
and installs the locked dependencies.
It's safe to run again.

Start the development server with:

```terminal
$ mise run dev
```

The server listens on port 4321,
or on `CONDUCTOR_PORT` when run from a Conductor workspace.
Changes to articles, the bibliography, and assets are picked up while it runs.

Run `mise tasks` to see every task.
The most common ones are:

| Task                        | Description                                                |
| --------------------------- | ---------------------------------------------------------- |
| `mise run build`            | Build the static site into `dist/`                         |
| `mise run check`            | Check formatting, lint, and types                          |
| `mise run test:unit`        | Run unit and rendering fixture tests                       |
| `mise run test:browser`     | Run browser tests for scripts and the built site           |
| `mise run check:site`       | Check the built site for broken links and other problems   |
| `mise run preview`          | Serve `dist/` with Cloudflare's local runtime              |
| `mise run content:update`   | Update the English articles to the latest published commit |

## How the Site Is Built

NSHipster.com is built with [Astro](https://astro.build).
Articles are rendered in the same order as the previous Jekyll site:
Liquid tags (with [LiquidJS](https://liquidjs.com)),
then Markdown (with Astro's Unified processor),
then HTML transformations such as heading anchors and code listing tabs.
The rendering code lives in `src/lib/render/`.

The site is moving from Liquid and Kramdown to Markdoc for articles in stages.
Converted articles in `collections/en/_posts/` use `.mdoc`,
with Markdoc tags mapped to the components in `src/components/articles/`:
`{% info %}`, `{% warning %}`, and `{% error %}` callout tags;
`{% book %}` for book links;
`{% cite %}` and `{% bibliography %}` for citations;
and `{% asset %}` for article assets.
Markdoc configuration in `markdoc.config.ts` handles tabbed code listings,
automatic heading anchors, flim-flam anchors, and camel-case line breaks.
Site-owned pages in `src/content/pages/` use MDX.

Articles were written for Kramdown,
so `src/lib/render/kramdown.ts` and `src/lib/render/markdown.ts`
reproduce the Kramdown behavior that articles rely on,
including Markdown inside HTML elements, header IDs,
definition lists, and paragraph wrapping in lists.
Code is highlighted with [Shiki](https://shiki.style),
and citations are formatted with [Citation.js](https://citation.js.org)
from `_bibliography/references.bib`.

Authors, books, and article-like pages live in `src/content/`.
Files served as-is from the site root, such as icons and `robots.txt`,
live in `public/`, which Astro copies to the output without changes.
`public/.well-known/` holds only the Brave publisher verification file.
The previous site also served the root files under `/.well-known/`;
those paths redirect to the root files.

Site icons are generated from `assets/images/logo.svg`.
Run `mise run icons:generate` after changing the logo artwork or colours.
The task updates the browser favicons, the Apple touch icon,
and the 192- and 512-pixel manifest icons.
It also generates a separate 512-pixel maskable icon
with the logo inside the circular safe area.
Existing icon URLs remain available for older clients.

Each article has a 1200 × 630 Open Graph image for link previews,
with its title set in Merriweather, its category, and its authors.
Other pages share an image with the site's tagline.
`src/lib/og-image.ts` lays out the images with Satori,
and `src/pages/assets/og/[name].png.ts` renders them with Sharp during the build.
Each file name includes a digest of the text, the fonts, the logo, and the layout code,
so link previews update when any of them change.

Files in `assets/` are published under `/assets/` with content-hashed names.
Use them in articles with the `{% asset %}` tag, as before.
Fonts and author portraits are the exceptions.
Merriweather and the Creative Commons symbols are configured
with Astro's fonts API in `astro.config.ts`,
and Astro resizes author portraits,
so each one is imported in `src/lib/images.ts`.

Images in articles get their width and height,
and every image after the first one loads lazily.
The images listed in `src/data/responsive-images.json`
also get copies 800 and 1200 pixels wide in `srcset`;
the original keeps its URL.
To find large images for that list,
run `mise run audit:weight`,
which reports the heaviest pages and the largest images.

`IMAGE_TRANSFORMATIONS` in `src/lib/image-transformations.ts`
serves images through [Cloudflare Image Transformations](https://developers.cloudflare.com/images/transform-images/transform-via-url/) instead.
Every PNG, JPEG, and WebP image in an article
then lists `/cdn-cgi/image/` copies in `srcset`,
at 400, 800, 1200, and 1600 pixels wide and at its own width,
and Cloudflare serves each one as AVIF or WebP to browsers that accept them.
Author portraits use the same URLs through `src/lib/image-service.ts`.
GIF, SVG, and TIFF images stay as they are.
Transformations must be enabled for the nshipster.com zone first,
under Images > Transformations in the Cloudflare dashboard;
the development server serves the original images at these URLs.

### Article Order and Update Dates

The home page's latest and recent articles
and the ten entries of the Atom feed are ordered newest first
by each article's `updated_at` front matter date,
or by its publication date if it has no `updated_at`.
Set `updated_at` only when a rewrite should appear as new:

```yaml
updated_at: 2026-10-09
```

Nothing else moves an article in these lists.
A new entry in `revisions` or a new `status.reviewed` date
does not bring an old article to the top of the home page or into the feed.
The latest `revisions` date is still the article's modification date:
the byline, `dateModified`, the sitemap's `lastmod`,
and the `<updated>` element of the article's feed entry use it.

### Markdown Versions of Articles

Each article is also published as Markdown
at its URL with `.md` appended, such as `/nscache.md`,
for agents and other programs that read the site.
The article's `<head>` links to it with `rel="alternate"`.
After the build, `src/integrations/static-files.ts` converts each page
that has this link with `src/lib/markdown-alternate.ts`;
the development server converts the page on request.
`_headers` serves these files as `text/markdown`
with `X-Robots-Tag: noindex`,
so that search engines index only the articles.

In production, the Worker in `src/worker.ts` also links each article
to its Markdown version in the `Link` response header.
A request for the article's URL that prefers `text/markdown` in its `Accept` header
gets the Markdown version, with `Content-Location: /nscache.md`.
Both versions are sent with `Vary: Accept`.
Browsers don't ask for `text/markdown`, so they always get HTML.

### Comparing with the Jekyll Site

`tests/reference/` records facts about the last Jekyll build of the site:
its routes, canonical URLs, feed entry IDs, heading anchors, and asset references.
`mise run reference:compare` checks the Astro build against them.
The feed check doesn't compare the feed's articles or their order,
which change with each new article and are covered by the unit and site tests.
It checks that the feed has as many entries as the Jekyll feed,
that each entry ID is unique and is the canonical URL of an article page,
and that the articles in the Jekyll feed still have those canonical URLs,
so that feed readers don't show an article again as a new entry.
To also compare the text and structure of every page,
build the Jekyll site from commit `55b5572`,
the last version deployed with Jekyll,
and pass its output directory:

```terminal
$ node scripts/compare-reference.ts path/to/jekyll/_site
```

Reviewed differences are listed with their reasons
in `tests/reference/accepted-differences.json`.

## Deploying

NSHipster.com is served by
[Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/).
`wrangler.jsonc` configures trailing-slash handling;
the build writes `_redirects` and `_headers` into `dist/`.

A small Worker in `src/worker.ts` runs before the static assets
for requests for pages and for paths that match no file.
`assets.run_worker_first` in `wrangler.jsonc` sends every path to the Worker
except those that it excludes with `!`:
`/assets/`, `/_astro/`, Markdown files, and the files at the site root.
Requests for those files go directly to the static assets.
`scripts/check-site.ts` checks that every page runs the Worker
and that every other file in `dist/` is excluded.

For a page, the Worker fetches the static asset,
which applies `_redirects`, trailing-slash handling, and `_headers`,
and adds a `Link` header that names the article's Markdown version.
It serves the Markdown version to requests that prefer it,
as described in [Markdown Versions of Articles](#markdown-versions-of-articles).
The Worker generates `/.well-known/security.txt` for each request,
so that its `Expires` date is always about a year away.
For a missing page or root file, it responds with the 404 page
and a `Cache-Control` header that makes browsers revalidate it.
A missing file under an excluded path,
such as `/assets/`, gets an empty 404 response from the static assets
with the headers of that path in `_headers`.
`_headers` doesn't apply to responses that the Worker creates,
so the Worker adds the security headers from `src/lib/security-headers.ts` itself.

The Worker also serves `mta-sts.nshipster.com`,
a second custom domain in `wrangler.jsonc`.
That host serves the [MTA-STS](https://www.rfc-editor.org/rfc/rfc8461) policy
for mail to `nshipster.com` at `/.well-known/mta-sts.txt`
and redirects other paths to the same path on `https://nshipster.com`.
The policy is in `src/lib/mta-sts.ts`.
Update it before you change the mail provider or MX records,
because mail servers cache the policy and refuse to deliver to MX hosts it doesn't list.
Files that `run_worker_first` excludes don't run the Worker on either host,
so `mta-sts.nshipster.com` serves those files instead of redirecting them.

Requests for static assets are free,
but every request that runs the Worker counts toward the Workers plan's request limit.
Each page view runs the Worker once,
so the site needs the Workers Paid plan;
the Free plan allows 100,000 requests a day
and responds to page requests over that limit with `429 Too Many Requests`.
Images, styles, scripts, and other files don't run the Worker.

The Cloudflare Git integration builds and deploys `master` to production.
It creates preview deployments for other branches.
The GitHub Actions workflow runs checks but does not deploy the site.

The build settings for the `nshipster` Worker
are configured in the Cloudflare dashboard:

| Setting        | Value                         |
| -------------- | ----------------------------- |
| Build command  | `npm ci && npm run build`     |
| Deploy command | `npx wrangler deploy`         |
| Build variable | `SKIP_DEPENDENCY_INSTALL = 1` |

The build image uses its default Node.js version
and doesn't read `mise.toml`.

Previews serve the site at a `workers.dev` URL.
To create a Preview of your current branch from your machine, run:

```terminal
$ mise run deploy:preview
```

Manual deployment uses your Wrangler login (`npx wrangler login`)
or the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` environment variables.

## Contact

Follow NSHipster on Twitter
([@NSHipster](https://twitter.com/NSHipster))

## License

All code is published under the
[MIT License](https://opensource.org/licenses/MIT).

All content is released under the
[Creative Commons BY-NC License](https://creativecommons.org/licenses/by-nc/4.0/).

NSHipster® and the NSHipster Logo
are registered trademarks of Read Evaluate Press, LLC.
