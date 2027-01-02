# Maintaining this site

## Check before you push
    python3 .github/scripts/check_site.py

## How changes reach the site
GitHub is the only source for the site.

1. Work on a branch and open a pull request. Cloudflare Pages builds a preview.
2. Check the preview, then merge to `site-supreme`. Cloudflare Pages publishes it
   to https://lelik.co.za.
3. To roll back, use **Revert** on the merged pull request.

Do not upload or deploy to Cloudflare by hand (dashboard uploads, `wrangler
deploy`), or the live site stops matching this repository.

Cloudflare account settings (DNS, email routing, redirects, analytics) are not
stored in this repository. Agree a change before making it, then record it in this
file.

## Adding a sample site
Add a `showcase` article in the "Our work" section of `index.html`, with its
screenshots (WebP) in `assets/images/work/`, and label it as a concept. `check_site.py` rejects links into the old `samples/` folder. Sites
built from template repositories live at their own URLs.

## Domain, email and analytics
- **Hosting:** Cloudflare Pages project `site-supreme` serves https://lelik.co.za.
  A redirect rule sends `www` to the bare domain.
- **Email:** Cloudflare Email Routing forwards `hello@` (and `dmarc@`, for mail
  reports) to a private mailbox. Change the destination in Cloudflare, never in
  this repository.
- **Analytics:** `js/analytics.js` loads Google and Cloudflare analytics only
  after consent. Keep Cloudflare's automatic injection and the Pages one-click
  Web Analytics switched **off**, or the beacon runs before consent and twice.

## Fonts and security policy
Fonts are in `assets/fonts` (SIL Open Font Licence). A new third-party service
must be added to the Content Security Policy in both pages and in `_headers`.
