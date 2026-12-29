# Maintaining this site

## Check before you push
    python3 .github/scripts/check_site.py

## Deploy, update and roll back
Work on a branch and open a pull request. Merging to `site-supreme` publishes
the site. To roll back, use **Revert** on the merged pull request.

## Adding a sample site
Add a `work-card` in the "Our work" section of `index.html` and label it as a
concept. `check_site.py` rejects links into the old `samples/` folder. Sites
built from template repositories live at their own URLs.

## Moving to lelik.co.za
1. Connect the domain to the host and wait for HTTPS to work.
2. Replace `https://capetownwebdesign.github.io/site-supreme/` with
   `https://lelik.co.za/` in `index.html`, `privacy.html`, `404.html`,
   `robots.txt` and `sitemap.xml`.
3. 301-redirect the old address. GitHub Pages does this when the custom domain
   is set on it. If Cloudflare serves the domain, plan the old address first.
4. Add the domain to Google Search Console and submit `sitemap.xml`.
5. In Cloudflare, turn off automatic Web Analytics injection, so the beacon
   only loads after consent.

## Fonts and security policy
Fonts are in `assets/fonts` (SIL Open Font Licence). A new third-party service
must be added to the Content Security Policy in both pages and in `_headers`.
