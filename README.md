# Container Router

Firefox extension that opens chosen URLs in specific Firefox containers.
Rules live outside the add-on, in Firefox managed storage, so changing them
needs no new release.

It uses Firefox's built-in containers, which installing it turns on. Manage
them at `about:preferences#containers`;
[Multi-Account Containers](https://addons.mozilla.org/firefox/addon/multi-account-containers/)
is optional. If you use it, don't also set "Always open in this container" for
a site a rule here covers, or the two add-ons will fight over the tab.

## Configure

Copy `config.example.json` to
`~/.mozilla/managed-storage/container-router@mstrelan.github.io.json`
(the file name and its `name` field must be the add-on ID) and edit `data.rules`.
Firefox reads it when the add-on starts: after a change, disable and re-enable
Container Router in `about:addons`, or restart Firefox.

Each rule names a container (by its name in Firefox) and lists
case-insensitive regular expressions, tested against the full URL:

- `match`: URLs that always open in this container. URLs that match no rule
  stay in whatever container their tab is in.
- `rewrite`: `{ "from", "to" }` pairs; a page or frame request in this
  container matching `from` is redirected to `url.replace(from, to)`
  (`$1` etc. work).

The example has one rule for a "Work" container: the example-org GitHub
organization and its Teams tenant open in Work, and Microsoft sign-ins in Work
go straight to the organization's Entra tenant.

`config.json` (gitignored) is a place to keep your own copy; symlink or copy it
to the path above.

The add-on asks for access to all sites because the rules can name any site.

## Develop

Load it temporarily: `about:debugging#/runtime/this-firefox` →
**Load Temporary Add-on…** → `manifest.json`.

## Release

1. Bump `version` in `manifest.json`.
2. `zip -j container-router.zip manifest.json background.js`
3. Upload at <https://addons.mozilla.org/developers/> as a new version of
   Container Router (the first release is submitted as a new add-on). For an
   unlisted ("On your own") version, download the signed `.xpi` and install it
   from `about:addons` → gear → **Install Add-on From File…**.

The add-on ID, `container-router@mstrelan.github.io`
(`browser_specific_settings.gecko.id` in `manifest.json`), must not change once
signed, or AMO and Firefox treat it as a different add-on.
