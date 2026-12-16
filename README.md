# Container Router

Firefox extension that opens chosen URLs in specific Firefox containers.

It uses Firefox's built-in containers, which installing it turns on. Manage
them at `about:preferences#containers`;
[Multi-Account Containers](https://addons.mozilla.org/firefox/addon/multi-account-containers/)
is optional. If you use it, don't also set "Always open in this container" for
a site a rule here covers, or the two add-ons will fight over the tab.

## Configure

Open `about:addons` → Container Router → **Options**, edit the rules (JSON) and
press **Save** (or Ctrl+S). Changes apply straight away. Rules are kept in
Firefox's sync storage, so Firefox Sync copies them to your other devices if
you sync add-ons.

Each rule names a container (by its name in Firefox) and lists:

- `hosts`: host names whose URLs always open in this container.
  `*.example.com` covers `example.com` and all its subdomains; a plain host
  matches only itself. Case doesn't matter.
- `match`: case-insensitive regular expressions, tested against the full URL,
  for URLs that always open in this container. Use these when the host alone
  isn't enough, such as one organization on GitHub. Backslashes are doubled,
  as JSON requires (`github\\.com`).
- `rewrite`: `{ "from", "to" }` pairs; a page or frame request in this
  container matching the regular expression `from` is redirected to
  `url.replace(from, to)` (`$1` etc. work).

URLs that match no rule stay in whatever container their tab is in. All three
lists are optional.

Saving refuses invalid JSON and invalid regular expressions and says what is
wrong, and warns when a rule names a container that doesn't exist.

[`config.example.json`](config.example.json) can be pasted in as a start. Its
one rule, for a "Work" container, opens the example-org Jira site, its GitHub
organization and its Teams tenant in Work, and sends Microsoft sign-ins in Work
straight to the organization's Entra tenant.

The add-on asks for access to all sites because the rules can name any site.

## Develop

Load it temporarily: `about:debugging#/runtime/this-firefox` →
**Load Temporary Add-on…** → `manifest.json`.

## Release

1. Bump `version` in `manifest.json`.
2. `zip -j container-router.zip manifest.json background.js rules.js options.html options.js`
3. Upload at <https://addons.mozilla.org/developers/> as a new version of
   Container Router (the first release is submitted as a new add-on). For an
   unlisted ("On your own") version, download the signed `.xpi` and install it
   from `about:addons` → gear → **Install Add-on From File…**.

The add-on ID, `container-router@mstrelan.github.io`
(`browser_specific_settings.gecko.id` in `manifest.json`), must not change once
signed, or AMO and Firefox treat it as a different add-on.
