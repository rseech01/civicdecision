# Florida Amendment 3 impact map — civicdecision.com

A single static page: one scrolling article with a sticky map, an Explore section, the full city and county table, and sources with the underlying data. No build step, no server code, no third-party requests (fonts, scripts and data are all in this repo).

## Files

```
index.html            the page (headline numbers, SEO tags and a no-JavaScript list are in the HTML)
assets/site.css       editorial styles (light and dark)
assets/js/app.js      map, story, explore, table and sources code
assets/js/data.js     all data: 411 cities, 67 counties, county shapes, source tables
assets/js/d3.min.js   D3 v7 (ISC licence)
assets/fonts/         Source Serif 4 and Inter, self-hosted (SIL Open Font Licence files included)
assets/og-image.png   1200×630 social preview
favicon.svg
robots.txt, sitemap.xml
_headers              Cloudflare Pages security and cache headers
```

## Deploy: GitHub → Cloudflare Pages

1. Create a new GitHub repository (for example `civicdecision`) and push the contents of this folder to its root, so `index.html` sits at the top level.
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git**, and pick the repository.
3. Build settings:
   - Framework preset: **None**
   - Build command: **leave empty**
   - Build output directory: **`/`** (the repository root)
4. Save and deploy. Every push to the main branch redeploys; other branches get preview URLs.
5. Custom domain: in the Pages project open **Custom domains → Set up a domain**, add `www.civicdecision.com`, and follow the DNS prompt (a CNAME to the `*.pages.dev` address; automatic if the domain's DNS is on Cloudflare). Optionally add a Redirect Rule so `civicdecision.com` → `https://www.civicdecision.com/`.

## If the address changes

The canonical URL `https://www.civicdecision.com/` appears in `index.html` (canonical, Open Graph, Twitter and JSON-LD tags), `robots.txt` and `sitemap.xml`. Find and replace it in those three files.

## Test locally

```
python3 -m http.server 8000
```
then open http://localhost:8000/. (Opening `index.html` straight from disk also works.)

## After launch

- Submit `https://www.civicdecision.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Check the preview card with any social link debugger.

## Versions

The version is shown in the page footer and is also added to the style and script addresses in `index.html` (for example `app.js?v=1.3.1`), so browsers always load the files that match the page. When you publish an update, find and replace the old version number everywhere in `index.html`. The `_headers` file makes browsers check for new code and styles on every visit.

- 1.3.1 (December 19, 2026): browsers now always load the current styles and code with the page (fixes a sideways scrollbar seen with an old cached copy).
- 1.3 (December 19, 2026): easier mouse navigation: pointer snaps to the nearest place, clickable names, zoom and pan buttons with drag to pan, county city list with previous/next, counties framed on their cities, no stray neighbor dots, profile no longer overflows.
- 1.2 (December 19, 2026): close-up insets for Southeast Florida and Tampa Bay, clearer dots and labels, sharper dark-mode grays.
- 1.1 (December 19, 2026): eight-chapter story; public-safety comparison; homeowner savings; local officials' estimates; chapter indicator; shareable links.
- 1.0 (December 19, 2026): editorial site for Cloudflare Pages.

## Data

Compiled December 18, 2026; updated December 19, 2026.
- Amendment 3 losses: Florida Office of Economic and Demographic Research (EDR) estimates, assuming 2025 tax rates. Counties also show the Florida Association of Counties estimate.
- Budgets: EDR local government fiscal data (DFS annual financial reports).
- Public-safety spending (police, fire, emergency; account 52x, governmental funds, mostly FY2025): EDR expenditure files for every city and county.
- Population and migration: U.S. Census Bureau Vintage 2025.
- How the amendment works and homeowner savings: Florida TaxWatch, NBC 6, FOX 13, WLRN/State Affairs (Florida Realtors' estimate), Axios Miami (Miami-Dade property appraiser), Leon County.
- Local officials' own estimates: 16 local news reports.

Full citations and every source table are in the page's "Sources and method" section.
