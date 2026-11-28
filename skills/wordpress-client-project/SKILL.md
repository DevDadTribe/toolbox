---
name: wordpress-client-project
description: Standard operating procedure for work on a client's WordPress site on any host, covering the first audit, stabilisation, updates, SEO, page-builder edits and content changes. Use when starting or resuming work on a client WordPress site, when asked to fix, audit, update or optimise one, or when a client site "keeps breaking on its own".
metadata:
  license: AGPL-3.0-or-later
  copyright: "2026 DevTribe Labs"
  homepage: https://github.com/DevDadTribe/toolbox
---

# Client WordPress projects

Agency work on a **client's** live WordPress site. Every rule below exists because the
opposite caused a wrong call on a live site. Read the whole file before the first change.

Companion script: `scripts/wp-audit.sh` in this skill's folder. It is a read-only health and
SEO audit over the REST API. Run `scripts/wp-audit.sh --help` for usage.

## 0. Establish the facts first

Never accept a stated premise about hosting, backups or what is installed. Measure it.

```
[ ] Host and panel       Who actually hosts it? Managed host, cPanel, a site builder's WordPress, a VPS?
[ ] Backups              At the HOST layer, not only a plugin. Frequency, retention, restore path.
[ ] WP and PHP versions  wp-admin > Tools > Site Health > Info
[ ] Theme                Parent theme, and whether a child theme exists
[ ] Plugins              Full list, versions, active and inactive
[ ] Page builder         Builder core vs Pro MAJOR versions (see section 2)
[ ] File access          SFTP, the host's file manager, the theme and plugin editors
[ ] Logins               How many people share how many accounts (see section 2)
[ ] CDN or edge          A CDN or WAF in front? Does it purge on save?
[ ] Staging              Does one exist? It almost always has its own database.
```

**One layer reporting empty is not the system having none.** A backup plugin with one old
backup does not mean "no backups": the host may take daily backups with 30-day retention.
Check the layer that actually owns the job before you call it missing.

**Look for the host panel's own tools before you call a task "client only".** Many managed hosts
offer PHP version switching, cache purge, search and replace, a file manager, backups, and a
one-click "log in to wp-admin" button. That button gives you a real admin session without
typing a password, which unlocks admin-only actions (permalink flush, plugin settings saves,
page-builder cache regeneration).

## 1. Get an Application Password first

Driving wp-admin through a browser is slow and fragile. A WordPress **Application Password**
turns every read and write into a `curl` call. Ask for one at kickoff.

1. Use a **dedicated agency user**, not the client's shared admin login. WordPress's edit lock
   is keyed to user ID, so a separate account also stops your writes colliding with theirs and
   keeps edits attributable.
2. The client opens that user's profile > **Application Passwords**, names it, clicks
   **Add New**, and copies the value. WordPress shows it once.
3. The value goes straight from the clipboard to a private file. It never passes through the
   chat. On macOS:

   ```bash
   d=~/.config/wp-audit; mkdir -p "$d"
   printf '%s' '<wp-username>' > "$d/<site>.user"
   pbpaste | tr -d '\n' > "$d/<site>.pass"
   chmod 600 "$d/<site>".*
   echo "stored $(wc -c < "$d/<site>.pass") bytes"
   ```

   Expect 29 bytes (24 characters in six groups of four, plus five spaces). Any other count
   means the clipboard held something else. Revoke and mint a new one.

- **Never ask the client to paste the password into the chat.** If it lands in a message,
  treat it as compromised and revoke it.
- **Never print the file.** Expand it inside the command, or let `wp-audit.sh` read it.
- **Check the feature is on.** Ask the users route for user 1's application passwords
  (`GET /wp-json/wp/v2/users` + `/1/application-passwords`) without logging in: 401 means
  enabled, 404 means disabled (some security plugins turn it off). It needs HTTPS.
- **Check capabilities, not the role name.** A custom role can have an odd name and still
  hold full admin rights. Read the current user (`/wp-json/wp/v2/users` + `/me?context=edit`)
  and look at `capabilities`.
- **Prove writes with a draft post you create and then force-delete,** not with a no-op write
  to a live page (that bumps `modified` and leaves a revision).
- **A lost result is not a skipped action.** If a write's response fails to parse, look for
  the side effect before you retry, or you create a second one.

What an Application Password reaches: posts, pages, media, taxonomies, raw content
(`context=edit`), Site Health tests, plugins and themes with versions, users and capabilities,
settings, and many SEO plugins' REST routes. What it does not reach: the wp-admin screens,
the filesystem (`wp-config.php`, `.htaccess`), the database, the CDN, and the host panel.

## 2. The usual causes of "it breaks on its own"

Check these four before you theorise, in this order:

1. **Page-builder major-version split.** A builder's Pro add-on often checks only a minimum
   core version, so Pro 3.x keeps running against core 4.x and the editor breaks at random
   with no error. Core and Pro major versions must match.
2. **Shared login.** If four editors share one account, WordPress's edit lock never fires,
   and two people editing one page silently overwrite each other. This is what "our updates
   just disappear" almost always means. The fix is individual accounts, not a plugin.
3. **Edge cache serving stale HTML.** Compare the CDN response with the origin byte for byte
   before you blame it.
4. **An auto-updating plugin with a history of breaking changes.** Check which plugins have
   auto-update on.

Rule each one out explicitly and write down what you ruled out, so nobody chases it again.

## 3. Safety rules

- **Verify a backup exists and is recent before the first change.** Name its date.
- **Major version jumps go through staging.** Minor and patch updates can go straight to live
  on a site with verified host backups. Say which you are doing and why.
- **Staging has its own database.** A password reset on live does not reach staging.
- **A staging "push to live" button overwrites live.** Never press it to "save" staging work.
- **Update one plugin at a time,** with a front-end check between each. Never bulk-update.
- **After any update, diff the whole active and inactive plugin list against the baseline.**
  Plugins sometimes come back deactivated after an update, a firewall or an analytics plugin
  included, and nobody notices for hours.
- **Never type the client's credentials or solve CAPTCHAs for them.** Hand those steps back.
- **Prefer the supported path over a file hack.** Edits to a parent theme's `functions.php` or
  a third-party plugin's PHP are wiped by the next update. If code must live on the site, ship
  a small purpose-built plugin (section 6).
- **Lint every custom plugin for security before it ships.** For example, the WordPress Coding
  Standards security sniffs (escaping, input sanitisation, nonces, prepared SQL) with PHPCS,
  run from a pre-commit hook.
- **Verify a built plugin ZIP by extracting it** (`unzip -p plugin.zip '*/plugin.php' | grep Version`),
  not by trusting the build step. Bump the version whenever the content changes.
- **Never block a revenue link to fire an analytics event.** Order, booking and "call now"
  links make the money. Fire the event and let the click go through; wrap the handler in
  `try/catch` so a script error can never reach the link.
- **Match outbound links by host name, not by substring.** `new URL(a.href).hostname` against
  an anchored pattern. A substring test also matches `brand.com.evil.example`.
- **In a support ticket, say what a file IS before you ask for an action on it.** "This is an
  active backdoor payload; we need its contents before it is deleted" gets a different result
  than "please delete this path". A fix that destroys the evidence is not a fix.
- **Before blaming DNS for a red badge, run the checks the vendor's robot runs:** every
  authoritative name server agrees, no `CAA` record forbids the issuing CA, DNSSEC is off or
  intact, and `/.well-known/acme-challenge/` answers 404, not 403 (a 403 is often a WAF).
- **Read a certificate's `notBefore` and `notAfter`.** A 90-day certificate renews about 30
  days before expiry, so a broken validation path fails a month before the expiry date.

## 4. Baseline crawl before any SEO proposal

Do not propose from impressions. Crawl the real sitemap and measure, per URL:

- HTTP status, `<title>` and its length, meta description and its length;
- `<h1>` count and text, main-content word count (strip header, footer and nav first);
- every JSON-LD `@type` present (parse it; `@type` is often an array);
- canonical and robots directives.

Then rank the gaps by **impact**, not by count. Forty broken titles are often **one** problem:
a title template that adds a long site name. Find the single upstream cause before you write
forty fixes. `wp-audit.sh` gives a first pass of the title and description numbers.

## 5. SEO plugin and sitemap traps

The examples name Rank Math, a common SEO plugin. Most SEO plugins have the same shape of trap.

- **Saving SEO plugin settings can 404 every sitemap.** After any settings save, go to
  Settings > Permalinks > Save (no value changes needed) and confirm `/sitemap_index.xml`
  answers 200. Screenshot the form first so you can prove Save changed nothing.
- **A sitemap that 404s is usually missing rewrite rules, not a broken sitemap.** If
  `/sitemap_index.xml` 404s but `/?sitemap=1` returns XML, only the URL mapping is missing.
  The permalinks save fixes it.
- **REST edits may never refresh a cached sitemap.** Some plugins only watch for changes inside
  wp-admin or cron, so after API edits the sitemap's `<lastmod>` values stay frozen and search
  engines are told nothing changed. Check it by diffing the sitemap's `<lastmod>` against
  `modified` from `/wp-json/wp/v2/pages?_fields=link,modified`. The flush is usually a
  settings save in wp-admin (change a value, save, change it back, save).
- **Before you rate a frozen sitemap an emergency, check instant indexing.** Some plugins push
  each URL to IndexNow on save, separate from the sitemap. If its log shows the changed URLs
  accepted, the frozen sitemap is a tidy-up, not an outage.
- **Write per-page SEO fields through the plugin's own endpoint,** not standard post meta, and
  read every write back from the rendered page, not from the API.
- **The SEO title is not the post title.** Changing the post title can rename the nav item
  that points at it.
- **A response with an empty id is often a failure.** Confirm a created redirect with
  `curl -I` on the old URL.
- **Never change a slug before counting the internal links that point at it.** Order: count
  inbound links, set up and test a redirect, change the slug and check old URL gives 301,
  then rewrite the internal links so they do not depend on the redirect.
- **"Empty" meta descriptions are often the breadcrumb.** With no excerpt, the description
  falls back to the first text on the page, which is often a breadcrumb widget. One cause,
  many pages.
- **A title template change moves every page at once.** Measure the new length distribution
  afterwards, and hand-write titles for pages that fall outside your target band.
- **Do not trust a plugin's own audit as proof.** A sitemap "OK" check may only test that the
  module is on, not that the URL answers. A `curl -I` outranks a green badge.
- **Link every new page from the navigation or another indexed page.** A page with zero
  internal links in rarely gets indexed, sitemap or not. Count links in before and after.

## 6. Content or code across many pages

**Do not hand-edit N page-builder documents.** For anything repeated across pages (FAQ blocks,
schema, disclaimers, calls to action), ship **one small plugin** with a data array keyed by
slug that renders both the visible HTML and any JSON-LD from the same source. That way:

- schema can never drift from the visible text (they are generated together);
- no page-builder document is touched, so no layout risk and no edit-lock collisions;
- rollback is one click, and the client can deactivate it without calling you;
- it survives theme and plugin updates.

Deliver it as a ZIP through Plugins > Add New > Upload Plugin. Activation is more reliable
over REST than by a click: `PUT /wp-json/wp/v2/plugins/<slug>/<slug>` with
`{"status":"active"}`. After activation, run your checks against the live site.

- **Schema must match visible content.** JSON-LD that describes FAQs not on the page breaks
  structured-data rules.
- **Client-side script injection does not reach AI crawlers.** Many AI crawlers do not run
  JavaScript. Anything meant for search or AI visibility must be in the server-rendered HTML.
  Use `<details>` and `<summary>` for accordions so the answer text stays in the raw HTML.

## 7. Page builders

The examples name Elementor; other builders have the same shape.

- **Avoid writing the builder's layout data directly** (for Elementor, `_elementor_data`).
  It is the layout; corrupting it breaks the page. Prefer the builder's own editor commands,
  which also go through its save pipeline.
- **A byte-exact read-back is not proof a setting took effect.** Builders can silently drop
  setting keys they do not recognise. Only the rendered page is proof. Read the real control
  name from the editor before you write.
- **After a direct data write, clear the builder's own render cache** (Elementor: Tools >
  Clear Files and Data, or `DELETE /wp-json/elementor/v1/cache` on recent versions). A CDN
  purge does not do it.
- **Count widgets before and after every save,** and check that there is exactly one `<h1>`
  and that header and footer still render.
- **A "403 on save" can be the CDN's firewall,** not WordPress. Large inline scripts in an HTML
  widget can trip managed WAF rules. Move the script into the builder's custom code feature
  (or a small plugin) and keep only markup in the widget.
- **When you swap an image, move the attachment ID, not just the URL.** WordPress builds
  `srcset` from the ID.
- **Write injected content as plain ASCII with HTML entities** to avoid encoding damage.

## 8. Measurement rules for site work

- **Verify from the served page, never from the admin screen.** A saved value in wp-admin is
  not proof it reached visitors.
- **Never measure from a logged-in browser.** Logged-in sessions often skip the cache and see
  different HTML.
- **A stale CDN makes a good write look like a failure.** Before you call a write failed,
  re-fetch with a cache-busting query string. Then purge and confirm the cache status header
  shows a miss or the `age` header resets. A success toast does not prove a purge landed.
- **Assume the host purges on nothing.** Purge after every change visitors should see, and
  purge again after your own checks, because your requests warm the cache with whatever was
  live at that moment.
- **Guard every fetch with a minimum size check.** A truncated response reads to any regex as
  a confident "missing".
- **Every negative needs a control.** "The tag is not there" means nothing until the same
  check finds a tag you know is there.
- **A tracking tag in the HTML is level 1 of 3.** Check that the id is in `<head>` on every
  page, that the vendor's config URL for that id answers 200, and that a real browser's network
  log shows the event accepted. Ad blockers on your own browser can fake a negative.
- **Measure image weight with `srcset` in mind,** at a stated viewport width. Re-encode only
  when the measured bytes go down.
- **Driven browser clicks can silently do nothing.** Verify every click by a change of state
  (URL, page text, a REST read), never by the click reporting success.

## 9. Deliverables for every engagement

1. A dated record of the work in the client's project folder: what you found, what you
   changed, how you verified it, and what is left.
2. A plain list of what you ruled out (section 2).
3. **What is NOT verified,** in those words.
4. If you found a compromise, a hidden admin account, malware or any security defect, the
   work is not finished until the client has a written report in plain language: summary,
   what we found, what we did, what this means for you (search impact and any credential
   exposure, stated honestly), what we need from you (numbered), and what happens next. Never
   overstate certainty: if credentials were readable but there is no sign of misuse, say
   exactly that.

## 10. Ethical and content rules

- **Never fabricate reviews, ratings or `AggregateRating` markup.** Mark up only real,
  verifiable reviews.
- **Legal, medical and financial content needs a real named author with credentials,** not a
  WordPress username. Check what the byline actually shows.
- **Open questions limit what you can write.** Ground every sentence in a service the site
  already claims. Say in the record which topics you left out and why.
- **Do not repeat an unverified claim in new copy.** If the site says "over 40 years" and the
  records disagree, flag it to the client. Do not repeat it and do not quietly delete it.
- **Never mass-produce location-by-service doorway pages.** Build a few genuinely local pages
  with real local substance, from a target list the client gives you.
- **Do not publish claims you cannot support** ("award-winning", "#1", fake scarcity). Flag
  them to the client.
- For regulated professions, keep advice general and keep the site's disclaimer on every page
  you add content to.

---

*`wordpress-client-project` from [DevDad's Toolbox](https://github.com/DevDadTribe/toolbox). AGPL-3.0-or-later (c) 2026 DevTribe Labs.*
