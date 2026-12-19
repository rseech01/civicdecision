# Florida Amendment 3 impact map: web files

Upload everything in this folder to the web folder that will serve the map, for example `https://yourdomain.org/florida-amendment-3-map/`.

| File | What it does |
|---|---|
| `index.html` | The map tool, with built-in search tags: title, description, canonical link, social preview tags and schema.org structured data (WebPage and Dataset). The headline numbers are already written into the page, and a plain list of every city and county is included for crawlers that don't run JavaScript. |
| `og-image.png` | The 1200×630 preview image shown when the link is shared on LinkedIn, X, Slack and similar sites. |
| `sitemap.xml` | Tells search engines the page exists. |
| `robots.txt` | Lets all crawlers in and points them to the sitemap. |

## Before you upload: set the real address

Every file uses the placeholder `https://www.example.com/florida-amendment-3-map/`. Find and replace it in `index.html`, `sitemap.xml` and `robots.txt` with the real address, keeping the trailing slash.

## Where each file goes

- `index.html`, `og-image.png` and `sitemap.xml` go in the map's folder.
- `robots.txt` only works at the site root (`https://yourdomain.org/robots.txt`). If the site already has one, don't replace it: add this one line to it:
  `Sitemap: https://yourdomain.org/florida-amendment-3-map/sitemap.xml`

## After it is live

1. In Google Search Console, add the site, submit the sitemap URL and use URL Inspection to request indexing.
2. In Bing Webmaster Tools, submit the same sitemap. Bing also feeds DuckDuckGo and Yahoo.
3. Check the structured data with Google's Rich Results Test (search.google.com/test/rich-results), and the social preview with LinkedIn's Post Inspector.
