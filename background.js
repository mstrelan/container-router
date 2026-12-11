"use strict";

// Rules come from storage.sync (see rules.js), edited on the options page.

const moving = new Set();
let rules = [];
// cookieStoreId -> container name.
let containers = new Map();

async function loadRules() {
  const { rules: raw = [] } = await browser.storage.sync.get("rules");
  const compiled = compileRules(raw);
  for (const e of compiled.errors) console.warn("Skipped:", e);
  rules = compiled.rules;
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && "rules" in changes) loadRules();
});

async function loadContainers() {
  const all = await browser.contextualIdentities.query({});
  containers = new Map(all.map((c) => [c.cookieStoreId, c.name]));
}

for (const e of ["onCreated", "onRemoved", "onUpdated"]) {
  browser.contextualIdentities[e].addListener(loadContainers);
}

const ready = Promise.all([loadRules(), loadContainers()]);

function containerId(name) {
  for (const [id, n] of containers) if (n === name) return id;
  console.warn(`No container named "${name}"`);
  return undefined;
}

// Container the URL should be in, or undefined to leave the tab alone.
function target(url) {
  for (const r of rules) if (ruleMatches(r, url)) return containerId(r.container);
  return undefined;
}

// Redirect URL for a request in this container, if a rewrite rule matches.
function rewrite(url, current) {
  const name = containers.get(current);
  for (const r of rules) {
    if (r.container !== name) continue;
    for (const { from, to } of r.rewrite) if (from.test(url)) return url.replace(from, to);
  }
  return undefined;
}

async function reopen(tabId, url, cookieStoreId) {
  moving.add(tabId);
  try {
    const tab = await browser.tabs.get(tabId);
    await browser.tabs.create({
      url,
      cookieStoreId,
      windowId: tab.windowId,
      index: tab.index + 1,
      active: tab.active,
      pinned: tab.pinned,
    });
    await browser.tabs.remove(tabId);
  } finally {
    moving.delete(tabId);
  }
}

// Full page loads: cancel and reopen in the right container, or rewrite.
browser.webRequest.onBeforeRequest.addListener(
  async (d) => {
    if (d.method !== "GET" || d.incognito) return {};
    await ready;
    if (d.type === "main_frame" && d.tabId >= 0 && !moving.has(d.tabId)) {
      const want = target(d.url);
      if (want && want !== d.cookieStoreId) {
        reopen(d.tabId, d.url, want);
        return { cancel: true };
      }
    }
    const redirectUrl = rewrite(d.url, d.cookieStoreId);
    return redirectUrl ? { redirectUrl } : {};
  },
  { urls: ["<all_urls>"], types: ["main_frame", "sub_frame"] },
  ["blocking"],
);

// In-page (pushState) navigation, such as GitHub's, never makes a main_frame
// request, so catch the URL change instead.
browser.tabs.onUpdated.addListener(
  async (tabId, change, tab) => {
    if (!change.url || moving.has(tabId) || tab.incognito) return;
    await ready;
    const want = target(change.url);
    if (want && want !== tab.cookieStoreId) reopen(tabId, change.url, want);
  },
  { properties: ["url"] },
);
