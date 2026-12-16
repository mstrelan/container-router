"use strict";

// Rules are stored in storage.sync, under "rules", as:
//   [{ "container": "Name", "hosts": [...], "match": [...],
//      "rewrite": [{ "from": "...", "to": "..." }] }]
//   hosts:   host names whose URLs always open in this container.
//            "*.example.com" also covers example.com's subdomains.
//   match:   case-insensitive regular expressions, tested against the full
//            URL, for URLs that always open in this container.
//   rewrite: requests in this container whose URL matches `from` (a regular
//            expression, as above) are redirected to url.replace(from, to).
// URLs that match no rule stay in whatever container their tab is in.

// Compiles stored rules. A bad entry is left out and described in `errors`,
// so one mistake doesn't disable every other rule.
function compileRules(raw) {
  const errors = [];
  if (!Array.isArray(raw)) {
    return { rules: [], errors: ['"rules" must be a list'] };
  }
  const list = (value, where) => {
    if (value === undefined) return [];
    if (Array.isArray(value)) return value;
    errors.push(`${where} must be a list`);
    return [];
  };
  const regex = (source, where) => {
    try {
      if (typeof source !== "string") throw new Error("must be a string");
      return new RegExp(source, "i");
    } catch (e) {
      errors.push(`${where}: ${e.message}`);
      return null;
    }
  };
  const rules = [];
  raw.forEach((r, i) => {
    if (typeof r?.container !== "string") {
      errors.push(`Rule ${i + 1}: "container" must be a container name`);
      return;
    }
    const at = `Rule ${i + 1} ("${r.container}")`;
    const hosts = list(r.hosts, `${at} hosts`).filter((h) => {
      if (typeof h === "string") return true;
      errors.push(`${at} hosts: ${JSON.stringify(h)} is not a host name`);
      return false;
    });
    rules.push({
      container: r.container,
      hosts: hosts.map((h) => h.toLowerCase()),
      match: list(r.match, `${at} match`)
        .map((s) => regex(s, `${at} match ${JSON.stringify(s)}`))
        .filter(Boolean),
      rewrite: list(r.rewrite, `${at} rewrite`)
        .map((w) => ({
          from: regex(w?.from, `${at} rewrite from ${JSON.stringify(w?.from)}`),
          to: String(w?.to ?? ""),
        }))
        .filter((w) => w.from),
    });
  });
  return { rules, errors };
}

function hostMatches(pattern, host) {
  if (pattern.startsWith("*.")) {
    return host === pattern.slice(2) || host.endsWith(pattern.slice(1));
  }
  return host === pattern;
}

// Whether a compiled rule sends this URL to its container.
function ruleMatches(rule, url) {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // Not a URL with a host; only `match` can apply.
  }
  return (
    (host !== "" && rule.hosts.some((h) => hostMatches(h, host))) ||
    rule.match.some((re) => re.test(url))
  );
}
